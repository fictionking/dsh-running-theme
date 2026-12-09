import test from 'node:test'
import assert from 'node:assert/strict'
import { admissionFacts, createRequestGate, fallbackGate, refusalMessage } from '../gate.js'

const request = (overrides = {}) => ({
  method: 'GET',
  url: '/inline-studio/registry',
  headers: { host: '127.0.0.1:54629' },
  socket: {},
  ...overrides,
})

test('no connection service refuses with 503', () => {
  assert.equal(createRequestGate(undefined)(request()), 503)
  assert.equal(createRequestGate({})(request()), 503)
})

test('legacy requestRejection decides the status', () => {
  const refused = createRequestGate({ requestRejection: () => 401 })
  assert.equal(refused(request()), 401)
  const admitted = createRequestGate({ requestRejection: () => undefined })
  assert.equal(admitted(request()), undefined)
})

test('a throwing gate refuses instead of admitting', () => {
  const broken = createRequestGate({ requestRejection: () => { throw new Error('boom') } })
  assert.equal(broken(request()), 403)
})

test('admit returns peer or rejection', () => {
  const admitted = createRequestGate({ admit: () => ({ peer: { id: 'browser' } }) })
  assert.equal(admitted(request()), undefined)
  const refused = createRequestGate({ admit: () => ({ rejection: 401 }) })
  assert.equal(refused(request()), 401)
  const undefinedAnswer = createRequestGate({ admit: () => undefined })
  assert.equal(undefinedAnswer(request()), 403)
})

test('admission facts keep the method, headers and absolute url', () => {
  const facts = admissionFacts(request({ method: 'POST', socket: { encrypted: true } }))
  assert.equal(facts.method, 'POST')
  assert.equal(facts.url, 'https://127.0.0.1:54629/inline-studio/registry')
  assert.equal(facts.headers.host, '127.0.0.1:54629')
})

test('fallback gate accepts loopback only', () => {
  assert.equal(fallbackGate(request()), undefined)
  assert.equal(fallbackGate(request({ headers: { host: 'localhost:8080' } })), undefined)
  assert.equal(fallbackGate(request({ headers: { host: '[::1]:8080' } })), undefined)
  assert.equal(fallbackGate(request({ headers: { host: 'evil.example.com' } })), 403)
})

test('refusal messages explain the status', () => {
  assert.match(refusalMessage(401), /登录/)
  assert.match(refusalMessage(503), /尚未就绪/)
  assert.match(refusalMessage(403), /不受信任/)
})
