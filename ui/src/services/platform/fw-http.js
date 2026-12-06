/*
 * 固件原生 JSAPI 的 HTTP 通道 (RK / CVI 共用)。
 *
 * 用途: 自研原生库 panet 不可用时 (包内没有 libs/*.so / 加载失败 / 运行时不支持
 * 动态 import) 的网络回退, 让界面照常工作而不是黑屏。
 *
 * 实测依据 (有道词典笔 CVI 机型, 固件 "IoT Miniapp" 1.6.3 / api=1):
 *   - $falcon.jsapi 暴露的模块: http 与 storage;
 *   - http.request 唯一可用签名:
 *       http.request({ url, method, timeout, headers: ['Name:value'] })
 *     返回 Promise:
 *       · 成功 (有响应体): { result: '<响应体字符串(已按 UTF-8 解码)>' }
 *       · 204 空响应:     { error: 3, result: { errorMessage: '... resCode:204' } }
 *       · 其它失败:       { error: 3, result: { errorMessage: '... resCode:xxx' } }
 *     固件不返回 HTTP 状态码/响应头, 只有响应体, 或 errorMessage 里的 resCode。
 *   - RK 固件同样提供 $falcon.jsapi.http (PR #9 已用它做 panet 空响应回退, 真机验证过)。
 *
 * 本层把固件的任意返回形态翻译成 net-core 的统一 raw 形态, 让 detect.js /
 * 认证适配器零感知。注意顺序: 204/失败的返回里 result 字段也在, 必须先认 error,
 * 否则 204 会被误当成 "200 + 空包体" 而判成门户拦截。
 */

/* 取固件 http 模块; 没有则返回 null (调用方据此报"该机型固件未提供网络接口") */
export function httpModule() {
  try {
    var j = globalThis.$falcon && globalThis.$falcon.jsapi
    var h = j && j.http
    return h && typeof h.request === 'function' ? h : null
  } catch (e) {
    return null
  }
}

/* 固件要求数组形态的 "Name:value" (对象形态会返回 url is empty / 挂起) */
export function asHeaderLines(headers) {
  var out = []
  if (!headers) return out
  if (Array.isArray(headers)) {
    for (var i = 0; i < headers.length; i++) out.push(String(headers[i]))
    return out
  }
  for (var k in headers) {
    if (!Object.prototype.hasOwnProperty.call(headers, k)) continue
    var v = headers[k]
    if (v == null) continue
    out.push(k + ':' + String(v).replace(/[\r\n]+/g, ' '))
  }
  return out
}

/* 从固件错误串里抠出 HTTP 状态码 (如 "... resCode:204") */
export function parseResCode(msg) {
  var m = /resCode\s*[:=]\s*(\d{3})/.exec(String(msg || ''))
  return m ? parseInt(m[1], 10) : 0
}

/* 固件返回值 -> net-core 的 raw 形态 */
export function toRaw(r) {
  if (r == null) throw new Error('固件 http 无返回')
  var err = r.error
  if (err != null && err !== 0 && err !== false) {
    var msg = ''
    if (r.result && typeof r.result === 'object' && r.result.errorMessage != null) msg = String(r.result.errorMessage)
    else if (typeof r.result === 'string') msg = r.result
    else msg = String(err)
    var code = parseResCode(msg)
    /* 204/其它 resCode: 固件其实完成了请求, 只是取响应体失败 —— 合成状态码 */
    if (code) return { statusCode: code, headerLines: [], body: new Uint8Array(0) }
    throw new Error('固件 http 错误: ' + msg)
  }
  if (r.result != null) {
    var body = r.result
    if (body && typeof body === 'object') {
      var st = body.statusCode != null ? body.statusCode : body.status != null ? body.status : 0
      var hd = body.headers || body.header || []
      var bd = body.body != null ? body.body : body.data
      if (bd != null) return { statusCode: st || 200, headers: hd, body: bd }
      if (typeof body.text === 'string') return { statusCode: st || 200, headers: hd, body: body.text }
    }
    return { statusCode: 200, body: body }
  }
  throw new Error('固件 http 返回未知形态')
}

/*
 * 用固件通道发一次请求, 返回 net-core 的 raw 形态。
 * ctx: { url, method, timeout, headers, body }
 */
export async function fwRequest(ctx) {
  var http = httpModule()
  if (!http) throw new Error('该机型固件未提供 $falcon.jsapi.http（无法联网认证）')
  var opts = { url: ctx.url, method: String(ctx.method || 'GET').toUpperCase(), timeout: ctx.timeout }
  var lines = asHeaderLines(ctx.headers)
  if (lines.length) opts.headers = lines
  if (ctx.body != null) {
    /* 固件文档未写 POST body 字段; 同时给 body/data, 由固件取其一 */
    opts.body = ctx.body
    opts.data = ctx.body
  }
  var r
  try {
    r = await http.request(opts)
  } catch (e) {
    throw new Error('固件 http.request 异常: ' + ((e && e.message) || e))
  }
  return toRaw(r)
}

/* 固件通道返回的 body 可能是字符串/Uint8Array/Array, 统一成 Uint8Array */
export function normalizeFirmwareRaw(raw) {
  var b = raw && raw.body
  var body
  if (b == null) body = new Uint8Array(0)
  else if (b instanceof Uint8Array) body = b
  else if (typeof b === 'string') {
    /* 固件返回的是【已按 UTF-8 解码的文本】, 直接按 latin1 取字节会让中文乱码。
     * 这里自己把 JS 字符串编回 UTF-8 字节。 */
    body = utf8Encode(b)
  } else if (b && b.length != null) body = new Uint8Array(b)
  else body = new Uint8Array(0)
  return {
    statusCode: raw && raw.statusCode,
    headers: (raw && raw.headers) || (raw && raw.headerLines) || [],
    body: body,
    url: raw && raw.url,
  }
}

/* JS 字符串 -> UTF-8 字节 (手写实现, 不依赖 TextEncoder: 部分固件没有它) */
function utf8Encode(s) {
  var out = []
  for (var i = 0; i < s.length; i++) {
    var c = s.charCodeAt(i)
    if (c < 0x80) {
      out.push(c)
    } else if (c < 0x800) {
      out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f))
    } else if (c >= 0xd800 && c <= 0xdfff) {
      /* 代理对 -> 4 字节 */
      var c2 = s.charCodeAt(i + 1)
      if (c <= 0xdbff && c2 >= 0xdc00 && c2 <= 0xdfff) {
        var cp = 0x10000 + ((c - 0xd800) << 10) + (c2 - 0xdc00)
        out.push(
          0xf0 | (cp >> 18),
          0x80 | ((cp >> 12) & 0x3f),
          0x80 | ((cp >> 6) & 0x3f),
          0x80 | (cp & 0x3f)
        )
        i++
        continue
      }
      out.push(0xef, 0xbf, 0xbd) /* 落单代理 -> U+FFFD */
    } else {
      out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f))
    }
  }
  return new Uint8Array(out)
}
