/**
 * DSH request gate for the plugin's HTTP routes.
 *
 * The routes are mounted on the bare `webServer`, which means they sit outside
 * the host's `/api` fence: without this check anyone who can reach the DSH port
 * (and, for mutating routes, any non-browser client) could read or rewrite
 * themes. Copying the host's own gate keeps us on the same rules as the rest of
 * the deployment: Host/Origin fence first, then the registered credential
 * providers (browser login), answering `{ peer }` or `{ rejection: status }`.
 *
 * Supported shapes:
 *   - `connection.requestRejection(request)` — DSH up to 0.2.2, returns a
 *     status number when the request must be refused, otherwise undefined.
 *   - `connection.admit(facts)` — DSH 0.2.3+, returns `{ peer }`,
 *     `{ rejection }`, or undefined.
 *
 * A host that offers neither is treated as "cannot check" and every request is
 * refused with 503 instead of quietly exposing the routes.
 */

/** The request as `connection.admit` reads it. */
export function admissionFacts(request) {
  const host = request.headers?.host ?? 'localhost'
  const scheme = request.socket?.encrypted === true ? 'https' : 'http'
  let url
  try {
    url = new URL(request.url ?? '/', `${scheme}://${host}`).href
  } catch {
    url = `${scheme}://localhost/`
  }
  return {
    method: request.method ?? 'GET',
    headers: request.headers ?? {},
    socket: request.socket,
    url,
  }
}

/** Warn once: a gate that keeps refusing should not spam the host log. */
let warned = false
function warnGateFailure(error) {
  if (warned) return
  warned = true
  const reason = error instanceof Error ? error.message : String(error)
  console.warn(`[dsh-running-theme] request gate failed, refusing until it recovers: ${reason}`)
}

/**
 * Turn a `connection` service into a function that answers a request with a
 * refusal status, or `undefined` when the request may proceed.
 */
export function createRequestGate(connection) {
  if (!connection || typeof connection !== 'object') {
    return () => 503
  }

  const legacy = connection.requestRejection
  if (typeof legacy === 'function') {
    return (request) => {
      try {
        const status = legacy.call(connection, request)
        return typeof status === 'number' ? status : undefined
      } catch (error) {
        // A gate that throws has not admitted anything.
        warnGateFailure(error)
        return 403
      }
    }
  }

  const admit = connection.admit
  if (typeof admit !== 'function') {
    return () => 503
  }

  return (request) => {
    try {
      const answer = admit.call(connection, admissionFacts(request))
      if (typeof answer?.rejection === 'number') return answer.rejection
      return answer === undefined ? 403 : undefined
    } catch (error) {
      warnGateFailure(error)
      return 403
    }
  }
}

const LOOPBACK = new Set(['localhost', '127.0.0.1', '::1', '[::1]'])

/**
 * Fallback when the host has no `connection` service (very old DSH): accept
 * only loopback authorities. DNS rebinding cannot forge a loopback Host for a
 * real request, so this keeps local use working without exposing the routes to
 * a page on another origin.
 */
export function fallbackGate(request) {
  const host = String(request.headers?.host ?? '')
  const name = host.replace(/:\d+$/, '')
  return LOOPBACK.has(name) ? undefined : 403
}

/** Human-readable reason for a refusal status, shown to the caller. */
export function refusalMessage(status) {
  if (status === 401) return '需要先登录 DSH：请重新打开 dsh web 启动时打印的网址。 / DSH login required.'
  if (status === 503) return 'DSH 的请求校验尚未就绪。 / DSH request check is not ready.'
  return '这个请求来自不受信任的来源，已拒绝。 / This request came from an untrusted origin and was refused.'
}
