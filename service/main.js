import { createRequire as __createRequire } from 'node:module'; const require = __createRequire(import.meta.url);
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
}) : x)(function(x) {
  if (typeof require !== "undefined") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});
var __commonJS = (cb, mod) => function __require2() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// node_modules/ws/lib/constants.js
var require_constants = __commonJS({
  "node_modules/ws/lib/constants.js"(exports, module) {
    "use strict";
    var BINARY_TYPES = ["nodebuffer", "arraybuffer", "fragments"];
    var hasBlob = typeof Blob !== "undefined";
    if (hasBlob) BINARY_TYPES.push("blob");
    module.exports = {
      BINARY_TYPES,
      EMPTY_BUFFER: Buffer.alloc(0),
      GUID: "258EAFA5-E914-47DA-95CA-C5AB0DC85B11",
      hasBlob,
      kForOnEventAttribute: /* @__PURE__ */ Symbol("kIsForOnEventAttribute"),
      kListener: /* @__PURE__ */ Symbol("kListener"),
      kStatusCode: /* @__PURE__ */ Symbol("status-code"),
      kWebSocket: /* @__PURE__ */ Symbol("websocket"),
      NOOP: () => {
      }
    };
  }
});

// node_modules/ws/lib/buffer-util.js
var require_buffer_util = __commonJS({
  "node_modules/ws/lib/buffer-util.js"(exports, module) {
    "use strict";
    var { EMPTY_BUFFER } = require_constants();
    var FastBuffer = Buffer[Symbol.species];
    function concat(list, totalLength) {
      if (list.length === 0) return EMPTY_BUFFER;
      if (list.length === 1) return list[0];
      const target = Buffer.allocUnsafe(totalLength);
      let offset = 0;
      for (let i = 0; i < list.length; i++) {
        const buf = list[i];
        target.set(buf, offset);
        offset += buf.length;
      }
      if (offset < totalLength) {
        return new FastBuffer(target.buffer, target.byteOffset, offset);
      }
      return target;
    }
    function _mask(source, mask, output, offset, length) {
      for (let i = 0; i < length; i++) {
        output[offset + i] = source[i] ^ mask[i & 3];
      }
    }
    function _unmask(buffer, mask) {
      for (let i = 0; i < buffer.length; i++) {
        buffer[i] ^= mask[i & 3];
      }
    }
    function toArrayBuffer(buf) {
      if (buf.length === buf.buffer.byteLength) {
        return buf.buffer;
      }
      return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length);
    }
    function toBuffer(data) {
      toBuffer.readOnly = true;
      if (Buffer.isBuffer(data)) return data;
      let buf;
      if (data instanceof ArrayBuffer) {
        buf = new FastBuffer(data);
      } else if (ArrayBuffer.isView(data)) {
        buf = new FastBuffer(data.buffer, data.byteOffset, data.byteLength);
      } else {
        buf = Buffer.from(data);
        toBuffer.readOnly = false;
      }
      return buf;
    }
    module.exports = {
      concat,
      mask: _mask,
      toArrayBuffer,
      toBuffer,
      unmask: _unmask
    };
    if (!process.env.WS_NO_BUFFER_UTIL) {
      try {
        const bufferUtil = __require("bufferutil");
        module.exports.mask = function(source, mask, output, offset, length) {
          if (length < 48) _mask(source, mask, output, offset, length);
          else bufferUtil.mask(source, mask, output, offset, length);
        };
        module.exports.unmask = function(buffer, mask) {
          if (buffer.length < 32) _unmask(buffer, mask);
          else bufferUtil.unmask(buffer, mask);
        };
      } catch (e) {
      }
    }
  }
});

// node_modules/ws/lib/limiter.js
var require_limiter = __commonJS({
  "node_modules/ws/lib/limiter.js"(exports, module) {
    "use strict";
    var kDone = /* @__PURE__ */ Symbol("kDone");
    var kRun = /* @__PURE__ */ Symbol("kRun");
    var Limiter = class {
      /**
       * Creates a new `Limiter`.
       *
       * @param {Number} [concurrency=Infinity] The maximum number of jobs allowed
       *     to run concurrently
       */
      constructor(concurrency) {
        this[kDone] = () => {
          this.pending--;
          this[kRun]();
        };
        this.concurrency = concurrency || Infinity;
        this.jobs = [];
        this.pending = 0;
      }
      /**
       * Adds a job to the queue.
       *
       * @param {Function} job The job to run
       * @public
       */
      add(job) {
        this.jobs.push(job);
        this[kRun]();
      }
      /**
       * Removes a job from the queue and runs it if possible.
       *
       * @private
       */
      [kRun]() {
        if (this.pending === this.concurrency) return;
        if (this.jobs.length) {
          const job = this.jobs.shift();
          this.pending++;
          job(this[kDone]);
        }
      }
    };
    module.exports = Limiter;
  }
});

// node_modules/ws/lib/permessage-deflate.js
var require_permessage_deflate = __commonJS({
  "node_modules/ws/lib/permessage-deflate.js"(exports, module) {
    "use strict";
    var zlib = __require("zlib");
    var bufferUtil = require_buffer_util();
    var Limiter = require_limiter();
    var { kStatusCode } = require_constants();
    var FastBuffer = Buffer[Symbol.species];
    var TRAILER = Buffer.from([0, 0, 255, 255]);
    var kPerMessageDeflate = /* @__PURE__ */ Symbol("permessage-deflate");
    var kTotalLength = /* @__PURE__ */ Symbol("total-length");
    var kCallback = /* @__PURE__ */ Symbol("callback");
    var kBuffers = /* @__PURE__ */ Symbol("buffers");
    var kError = /* @__PURE__ */ Symbol("error");
    var zlibLimiter;
    var PerMessageDeflate = class {
      /**
       * Creates a PerMessageDeflate instance.
       *
       * @param {Object} [options] Configuration options
       * @param {(Boolean|Number)} [options.clientMaxWindowBits] Advertise support
       *     for, or request, a custom client window size
       * @param {Boolean} [options.clientNoContextTakeover=false] Advertise/
       *     acknowledge disabling of client context takeover
       * @param {Number} [options.concurrencyLimit=10] The number of concurrent
       *     calls to zlib
       * @param {(Boolean|Number)} [options.serverMaxWindowBits] Request/confirm the
       *     use of a custom server window size
       * @param {Boolean} [options.serverNoContextTakeover=false] Request/accept
       *     disabling of server context takeover
       * @param {Number} [options.threshold=1024] Size (in bytes) below which
       *     messages should not be compressed if context takeover is disabled
       * @param {Object} [options.zlibDeflateOptions] Options to pass to zlib on
       *     deflate
       * @param {Object} [options.zlibInflateOptions] Options to pass to zlib on
       *     inflate
       * @param {Boolean} [isServer=false] Create the instance in either server or
       *     client mode
       * @param {Number} [maxPayload=0] The maximum allowed message length
       */
      constructor(options, isServer, maxPayload) {
        this._maxPayload = maxPayload | 0;
        this._options = options || {};
        this._threshold = this._options.threshold !== void 0 ? this._options.threshold : 1024;
        this._isServer = !!isServer;
        this._deflate = null;
        this._inflate = null;
        this.params = null;
        if (!zlibLimiter) {
          const concurrency = this._options.concurrencyLimit !== void 0 ? this._options.concurrencyLimit : 10;
          zlibLimiter = new Limiter(concurrency);
        }
      }
      /**
       * @type {String}
       */
      static get extensionName() {
        return "permessage-deflate";
      }
      /**
       * Create an extension negotiation offer.
       *
       * @return {Object} Extension parameters
       * @public
       */
      offer() {
        const params = {};
        if (this._options.serverNoContextTakeover) {
          params.server_no_context_takeover = true;
        }
        if (this._options.clientNoContextTakeover) {
          params.client_no_context_takeover = true;
        }
        if (this._options.serverMaxWindowBits) {
          params.server_max_window_bits = this._options.serverMaxWindowBits;
        }
        if (this._options.clientMaxWindowBits) {
          params.client_max_window_bits = this._options.clientMaxWindowBits;
        } else if (this._options.clientMaxWindowBits == null) {
          params.client_max_window_bits = true;
        }
        return params;
      }
      /**
       * Accept an extension negotiation offer/response.
       *
       * @param {Array} configurations The extension negotiation offers/reponse
       * @return {Object} Accepted configuration
       * @public
       */
      accept(configurations) {
        configurations = this.normalizeParams(configurations);
        this.params = this._isServer ? this.acceptAsServer(configurations) : this.acceptAsClient(configurations);
        return this.params;
      }
      /**
       * Releases all resources used by the extension.
       *
       * @public
       */
      cleanup() {
        if (this._inflate) {
          this._inflate.close();
          this._inflate = null;
        }
        if (this._deflate) {
          const callback = this._deflate[kCallback];
          this._deflate.close();
          this._deflate = null;
          if (callback) {
            callback(
              new Error(
                "The deflate stream was closed while data was being processed"
              )
            );
          }
        }
      }
      /**
       *  Accept an extension negotiation offer.
       *
       * @param {Array} offers The extension negotiation offers
       * @return {Object} Accepted configuration
       * @private
       */
      acceptAsServer(offers) {
        const opts = this._options;
        const accepted = offers.find((params) => {
          if (opts.serverNoContextTakeover === false && params.server_no_context_takeover || params.server_max_window_bits && (opts.serverMaxWindowBits === false || typeof opts.serverMaxWindowBits === "number" && opts.serverMaxWindowBits > params.server_max_window_bits) || typeof opts.clientMaxWindowBits === "number" && !params.client_max_window_bits) {
            return false;
          }
          return true;
        });
        if (!accepted) {
          throw new Error("None of the extension offers can be accepted");
        }
        if (opts.serverNoContextTakeover) {
          accepted.server_no_context_takeover = true;
        }
        if (opts.clientNoContextTakeover) {
          accepted.client_no_context_takeover = true;
        }
        if (typeof opts.serverMaxWindowBits === "number") {
          accepted.server_max_window_bits = opts.serverMaxWindowBits;
        }
        if (typeof opts.clientMaxWindowBits === "number") {
          accepted.client_max_window_bits = opts.clientMaxWindowBits;
        } else if (accepted.client_max_window_bits === true || opts.clientMaxWindowBits === false) {
          delete accepted.client_max_window_bits;
        }
        return accepted;
      }
      /**
       * Accept the extension negotiation response.
       *
       * @param {Array} response The extension negotiation response
       * @return {Object} Accepted configuration
       * @private
       */
      acceptAsClient(response) {
        const params = response[0];
        if (this._options.clientNoContextTakeover === false && params.client_no_context_takeover) {
          throw new Error('Unexpected parameter "client_no_context_takeover"');
        }
        if (!params.client_max_window_bits) {
          if (typeof this._options.clientMaxWindowBits === "number") {
            params.client_max_window_bits = this._options.clientMaxWindowBits;
          }
        } else if (this._options.clientMaxWindowBits === false || typeof this._options.clientMaxWindowBits === "number" && params.client_max_window_bits > this._options.clientMaxWindowBits) {
          throw new Error(
            'Unexpected or invalid parameter "client_max_window_bits"'
          );
        }
        return params;
      }
      /**
       * Normalize parameters.
       *
       * @param {Array} configurations The extension negotiation offers/reponse
       * @return {Array} The offers/response with normalized parameters
       * @private
       */
      normalizeParams(configurations) {
        configurations.forEach((params) => {
          Object.keys(params).forEach((key) => {
            let value = params[key];
            if (value.length > 1) {
              throw new Error(`Parameter "${key}" must have only a single value`);
            }
            value = value[0];
            if (key === "client_max_window_bits") {
              if (value !== true) {
                const num = +value;
                if (!Number.isInteger(num) || num < 8 || num > 15) {
                  throw new TypeError(
                    `Invalid value for parameter "${key}": ${value}`
                  );
                }
                value = num;
              } else if (!this._isServer) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
            } else if (key === "server_max_window_bits") {
              const num = +value;
              if (!Number.isInteger(num) || num < 8 || num > 15) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
              value = num;
            } else if (key === "client_no_context_takeover" || key === "server_no_context_takeover") {
              if (value !== true) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
            } else {
              throw new Error(`Unknown parameter "${key}"`);
            }
            params[key] = value;
          });
        });
        return configurations;
      }
      /**
       * Decompress data. Concurrency limited.
       *
       * @param {Buffer} data Compressed data
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @public
       */
      decompress(data, fin, callback) {
        zlibLimiter.add((done) => {
          this._decompress(data, fin, (err, result) => {
            done();
            callback(err, result);
          });
        });
      }
      /**
       * Compress data. Concurrency limited.
       *
       * @param {(Buffer|String)} data Data to compress
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @public
       */
      compress(data, fin, callback) {
        zlibLimiter.add((done) => {
          this._compress(data, fin, (err, result) => {
            done();
            callback(err, result);
          });
        });
      }
      /**
       * Decompress data.
       *
       * @param {Buffer} data Compressed data
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @private
       */
      _decompress(data, fin, callback) {
        const endpoint = this._isServer ? "client" : "server";
        if (!this._inflate) {
          const key = `${endpoint}_max_window_bits`;
          const windowBits = typeof this.params[key] !== "number" ? zlib.Z_DEFAULT_WINDOWBITS : this.params[key];
          this._inflate = zlib.createInflateRaw({
            ...this._options.zlibInflateOptions,
            windowBits
          });
          this._inflate[kPerMessageDeflate] = this;
          this._inflate[kTotalLength] = 0;
          this._inflate[kBuffers] = [];
          this._inflate.on("error", inflateOnError);
          this._inflate.on("data", inflateOnData);
        }
        this._inflate[kCallback] = callback;
        this._inflate.write(data);
        if (fin) this._inflate.write(TRAILER);
        this._inflate.flush(() => {
          const err = this._inflate[kError];
          if (err) {
            this._inflate.close();
            this._inflate = null;
            callback(err);
            return;
          }
          const data2 = bufferUtil.concat(
            this._inflate[kBuffers],
            this._inflate[kTotalLength]
          );
          if (this._inflate._readableState.endEmitted) {
            this._inflate.close();
            this._inflate = null;
          } else {
            this._inflate[kTotalLength] = 0;
            this._inflate[kBuffers] = [];
            if (fin && this.params[`${endpoint}_no_context_takeover`]) {
              this._inflate.reset();
            }
          }
          callback(null, data2);
        });
      }
      /**
       * Compress data.
       *
       * @param {(Buffer|String)} data Data to compress
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @private
       */
      _compress(data, fin, callback) {
        const endpoint = this._isServer ? "server" : "client";
        if (!this._deflate) {
          const key = `${endpoint}_max_window_bits`;
          const windowBits = typeof this.params[key] !== "number" ? zlib.Z_DEFAULT_WINDOWBITS : this.params[key];
          this._deflate = zlib.createDeflateRaw({
            ...this._options.zlibDeflateOptions,
            windowBits
          });
          this._deflate[kTotalLength] = 0;
          this._deflate[kBuffers] = [];
          this._deflate.on("data", deflateOnData);
        }
        this._deflate[kCallback] = callback;
        this._deflate.write(data);
        this._deflate.flush(zlib.Z_SYNC_FLUSH, () => {
          if (!this._deflate) {
            return;
          }
          let data2 = bufferUtil.concat(
            this._deflate[kBuffers],
            this._deflate[kTotalLength]
          );
          if (fin) {
            data2 = new FastBuffer(data2.buffer, data2.byteOffset, data2.length - 4);
          }
          this._deflate[kCallback] = null;
          this._deflate[kTotalLength] = 0;
          this._deflate[kBuffers] = [];
          if (fin && this.params[`${endpoint}_no_context_takeover`]) {
            this._deflate.reset();
          }
          callback(null, data2);
        });
      }
    };
    module.exports = PerMessageDeflate;
    function deflateOnData(chunk) {
      this[kBuffers].push(chunk);
      this[kTotalLength] += chunk.length;
    }
    function inflateOnData(chunk) {
      this[kTotalLength] += chunk.length;
      if (this[kPerMessageDeflate]._maxPayload < 1 || this[kTotalLength] <= this[kPerMessageDeflate]._maxPayload) {
        this[kBuffers].push(chunk);
        return;
      }
      this[kError] = new RangeError("Max payload size exceeded");
      this[kError].code = "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH";
      this[kError][kStatusCode] = 1009;
      this.removeListener("data", inflateOnData);
      this.reset();
    }
    function inflateOnError(err) {
      this[kPerMessageDeflate]._inflate = null;
      if (this[kError]) {
        this[kCallback](this[kError]);
        return;
      }
      err[kStatusCode] = 1007;
      this[kCallback](err);
    }
  }
});

// node_modules/ws/lib/validation.js
var require_validation = __commonJS({
  "node_modules/ws/lib/validation.js"(exports, module) {
    "use strict";
    var { isUtf8 } = __require("buffer");
    var { hasBlob } = require_constants();
    var tokenChars = [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      // 0 - 15
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      // 16 - 31
      0,
      1,
      0,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      1,
      1,
      0,
      1,
      1,
      0,
      // 32 - 47
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      0,
      0,
      0,
      0,
      // 48 - 63
      0,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      // 64 - 79
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      0,
      1,
      1,
      // 80 - 95
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      // 96 - 111
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      1,
      0,
      1,
      0
      // 112 - 127
    ];
    function isValidStatusCode(code) {
      return code >= 1e3 && code <= 1014 && code !== 1004 && code !== 1005 && code !== 1006 || code >= 3e3 && code <= 4999;
    }
    function _isValidUTF8(buf) {
      const len = buf.length;
      let i = 0;
      while (i < len) {
        if ((buf[i] & 128) === 0) {
          i++;
        } else if ((buf[i] & 224) === 192) {
          if (i + 1 === len || (buf[i + 1] & 192) !== 128 || (buf[i] & 254) === 192) {
            return false;
          }
          i += 2;
        } else if ((buf[i] & 240) === 224) {
          if (i + 2 >= len || (buf[i + 1] & 192) !== 128 || (buf[i + 2] & 192) !== 128 || buf[i] === 224 && (buf[i + 1] & 224) === 128 || // Overlong
          buf[i] === 237 && (buf[i + 1] & 224) === 160) {
            return false;
          }
          i += 3;
        } else if ((buf[i] & 248) === 240) {
          if (i + 3 >= len || (buf[i + 1] & 192) !== 128 || (buf[i + 2] & 192) !== 128 || (buf[i + 3] & 192) !== 128 || buf[i] === 240 && (buf[i + 1] & 240) === 128 || // Overlong
          buf[i] === 244 && buf[i + 1] > 143 || buf[i] > 244) {
            return false;
          }
          i += 4;
        } else {
          return false;
        }
      }
      return true;
    }
    function isBlob(value) {
      return hasBlob && typeof value === "object" && typeof value.arrayBuffer === "function" && typeof value.type === "string" && typeof value.stream === "function" && (value[Symbol.toStringTag] === "Blob" || value[Symbol.toStringTag] === "File");
    }
    module.exports = {
      isBlob,
      isValidStatusCode,
      isValidUTF8: _isValidUTF8,
      tokenChars
    };
    if (isUtf8) {
      module.exports.isValidUTF8 = function(buf) {
        return buf.length < 24 ? _isValidUTF8(buf) : isUtf8(buf);
      };
    } else if (!process.env.WS_NO_UTF_8_VALIDATE) {
      try {
        const isValidUTF8 = __require("utf-8-validate");
        module.exports.isValidUTF8 = function(buf) {
          return buf.length < 32 ? _isValidUTF8(buf) : isValidUTF8(buf);
        };
      } catch (e) {
      }
    }
  }
});

// node_modules/ws/lib/receiver.js
var require_receiver = __commonJS({
  "node_modules/ws/lib/receiver.js"(exports, module) {
    "use strict";
    var { Writable } = __require("stream");
    var PerMessageDeflate = require_permessage_deflate();
    var {
      BINARY_TYPES,
      EMPTY_BUFFER,
      kStatusCode,
      kWebSocket
    } = require_constants();
    var { concat, toArrayBuffer, unmask } = require_buffer_util();
    var { isValidStatusCode, isValidUTF8 } = require_validation();
    var FastBuffer = Buffer[Symbol.species];
    var GET_INFO = 0;
    var GET_PAYLOAD_LENGTH_16 = 1;
    var GET_PAYLOAD_LENGTH_64 = 2;
    var GET_MASK = 3;
    var GET_DATA = 4;
    var INFLATING = 5;
    var DEFER_EVENT = 6;
    var Receiver2 = class extends Writable {
      /**
       * Creates a Receiver instance.
       *
       * @param {Object} [options] Options object
       * @param {Boolean} [options.allowSynchronousEvents=true] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {String} [options.binaryType=nodebuffer] The type for binary data
       * @param {Object} [options.extensions] An object containing the negotiated
       *     extensions
       * @param {Boolean} [options.isServer=false] Specifies whether to operate in
       *     client or server mode
       * @param {Number} [options.maxPayload=0] The maximum allowed message length
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       */
      constructor(options = {}) {
        super();
        this._allowSynchronousEvents = options.allowSynchronousEvents !== void 0 ? options.allowSynchronousEvents : true;
        this._binaryType = options.binaryType || BINARY_TYPES[0];
        this._extensions = options.extensions || {};
        this._isServer = !!options.isServer;
        this._maxPayload = options.maxPayload | 0;
        this._skipUTF8Validation = !!options.skipUTF8Validation;
        this[kWebSocket] = void 0;
        this._bufferedBytes = 0;
        this._buffers = [];
        this._compressed = false;
        this._payloadLength = 0;
        this._mask = void 0;
        this._fragmented = 0;
        this._masked = false;
        this._fin = false;
        this._opcode = 0;
        this._totalPayloadLength = 0;
        this._messageLength = 0;
        this._fragments = [];
        this._errored = false;
        this._loop = false;
        this._state = GET_INFO;
      }
      /**
       * Implements `Writable.prototype._write()`.
       *
       * @param {Buffer} chunk The chunk of data to write
       * @param {String} encoding The character encoding of `chunk`
       * @param {Function} cb Callback
       * @private
       */
      _write(chunk, encoding, cb) {
        if (this._opcode === 8 && this._state == GET_INFO) return cb();
        this._bufferedBytes += chunk.length;
        this._buffers.push(chunk);
        this.startLoop(cb);
      }
      /**
       * Consumes `n` bytes from the buffered data.
       *
       * @param {Number} n The number of bytes to consume
       * @return {Buffer} The consumed bytes
       * @private
       */
      consume(n) {
        this._bufferedBytes -= n;
        if (n === this._buffers[0].length) return this._buffers.shift();
        if (n < this._buffers[0].length) {
          const buf = this._buffers[0];
          this._buffers[0] = new FastBuffer(
            buf.buffer,
            buf.byteOffset + n,
            buf.length - n
          );
          return new FastBuffer(buf.buffer, buf.byteOffset, n);
        }
        const dst = Buffer.allocUnsafe(n);
        do {
          const buf = this._buffers[0];
          const offset = dst.length - n;
          if (n >= buf.length) {
            dst.set(this._buffers.shift(), offset);
          } else {
            dst.set(new Uint8Array(buf.buffer, buf.byteOffset, n), offset);
            this._buffers[0] = new FastBuffer(
              buf.buffer,
              buf.byteOffset + n,
              buf.length - n
            );
          }
          n -= buf.length;
        } while (n > 0);
        return dst;
      }
      /**
       * Starts the parsing loop.
       *
       * @param {Function} cb Callback
       * @private
       */
      startLoop(cb) {
        this._loop = true;
        do {
          switch (this._state) {
            case GET_INFO:
              this.getInfo(cb);
              break;
            case GET_PAYLOAD_LENGTH_16:
              this.getPayloadLength16(cb);
              break;
            case GET_PAYLOAD_LENGTH_64:
              this.getPayloadLength64(cb);
              break;
            case GET_MASK:
              this.getMask();
              break;
            case GET_DATA:
              this.getData(cb);
              break;
            case INFLATING:
            case DEFER_EVENT:
              this._loop = false;
              return;
          }
        } while (this._loop);
        if (!this._errored) cb();
      }
      /**
       * Reads the first two bytes of a frame.
       *
       * @param {Function} cb Callback
       * @private
       */
      getInfo(cb) {
        if (this._bufferedBytes < 2) {
          this._loop = false;
          return;
        }
        const buf = this.consume(2);
        if ((buf[0] & 48) !== 0) {
          const error = this.createError(
            RangeError,
            "RSV2 and RSV3 must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_RSV_2_3"
          );
          cb(error);
          return;
        }
        const compressed = (buf[0] & 64) === 64;
        if (compressed && !this._extensions[PerMessageDeflate.extensionName]) {
          const error = this.createError(
            RangeError,
            "RSV1 must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_RSV_1"
          );
          cb(error);
          return;
        }
        this._fin = (buf[0] & 128) === 128;
        this._opcode = buf[0] & 15;
        this._payloadLength = buf[1] & 127;
        if (this._opcode === 0) {
          if (compressed) {
            const error = this.createError(
              RangeError,
              "RSV1 must be clear",
              true,
              1002,
              "WS_ERR_UNEXPECTED_RSV_1"
            );
            cb(error);
            return;
          }
          if (!this._fragmented) {
            const error = this.createError(
              RangeError,
              "invalid opcode 0",
              true,
              1002,
              "WS_ERR_INVALID_OPCODE"
            );
            cb(error);
            return;
          }
          this._opcode = this._fragmented;
        } else if (this._opcode === 1 || this._opcode === 2) {
          if (this._fragmented) {
            const error = this.createError(
              RangeError,
              `invalid opcode ${this._opcode}`,
              true,
              1002,
              "WS_ERR_INVALID_OPCODE"
            );
            cb(error);
            return;
          }
          this._compressed = compressed;
        } else if (this._opcode > 7 && this._opcode < 11) {
          if (!this._fin) {
            const error = this.createError(
              RangeError,
              "FIN must be set",
              true,
              1002,
              "WS_ERR_EXPECTED_FIN"
            );
            cb(error);
            return;
          }
          if (compressed) {
            const error = this.createError(
              RangeError,
              "RSV1 must be clear",
              true,
              1002,
              "WS_ERR_UNEXPECTED_RSV_1"
            );
            cb(error);
            return;
          }
          if (this._payloadLength > 125 || this._opcode === 8 && this._payloadLength === 1) {
            const error = this.createError(
              RangeError,
              `invalid payload length ${this._payloadLength}`,
              true,
              1002,
              "WS_ERR_INVALID_CONTROL_PAYLOAD_LENGTH"
            );
            cb(error);
            return;
          }
        } else {
          const error = this.createError(
            RangeError,
            `invalid opcode ${this._opcode}`,
            true,
            1002,
            "WS_ERR_INVALID_OPCODE"
          );
          cb(error);
          return;
        }
        if (!this._fin && !this._fragmented) this._fragmented = this._opcode;
        this._masked = (buf[1] & 128) === 128;
        if (this._isServer) {
          if (!this._masked) {
            const error = this.createError(
              RangeError,
              "MASK must be set",
              true,
              1002,
              "WS_ERR_EXPECTED_MASK"
            );
            cb(error);
            return;
          }
        } else if (this._masked) {
          const error = this.createError(
            RangeError,
            "MASK must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_MASK"
          );
          cb(error);
          return;
        }
        if (this._payloadLength === 126) this._state = GET_PAYLOAD_LENGTH_16;
        else if (this._payloadLength === 127) this._state = GET_PAYLOAD_LENGTH_64;
        else this.haveLength(cb);
      }
      /**
       * Gets extended payload length (7+16).
       *
       * @param {Function} cb Callback
       * @private
       */
      getPayloadLength16(cb) {
        if (this._bufferedBytes < 2) {
          this._loop = false;
          return;
        }
        this._payloadLength = this.consume(2).readUInt16BE(0);
        this.haveLength(cb);
      }
      /**
       * Gets extended payload length (7+64).
       *
       * @param {Function} cb Callback
       * @private
       */
      getPayloadLength64(cb) {
        if (this._bufferedBytes < 8) {
          this._loop = false;
          return;
        }
        const buf = this.consume(8);
        const num = buf.readUInt32BE(0);
        if (num > Math.pow(2, 53 - 32) - 1) {
          const error = this.createError(
            RangeError,
            "Unsupported WebSocket frame: payload length > 2^53 - 1",
            false,
            1009,
            "WS_ERR_UNSUPPORTED_DATA_PAYLOAD_LENGTH"
          );
          cb(error);
          return;
        }
        this._payloadLength = num * Math.pow(2, 32) + buf.readUInt32BE(4);
        this.haveLength(cb);
      }
      /**
       * Payload length has been read.
       *
       * @param {Function} cb Callback
       * @private
       */
      haveLength(cb) {
        if (this._payloadLength && this._opcode < 8) {
          this._totalPayloadLength += this._payloadLength;
          if (this._totalPayloadLength > this._maxPayload && this._maxPayload > 0) {
            const error = this.createError(
              RangeError,
              "Max payload size exceeded",
              false,
              1009,
              "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH"
            );
            cb(error);
            return;
          }
        }
        if (this._masked) this._state = GET_MASK;
        else this._state = GET_DATA;
      }
      /**
       * Reads mask bytes.
       *
       * @private
       */
      getMask() {
        if (this._bufferedBytes < 4) {
          this._loop = false;
          return;
        }
        this._mask = this.consume(4);
        this._state = GET_DATA;
      }
      /**
       * Reads data bytes.
       *
       * @param {Function} cb Callback
       * @private
       */
      getData(cb) {
        let data = EMPTY_BUFFER;
        if (this._payloadLength) {
          if (this._bufferedBytes < this._payloadLength) {
            this._loop = false;
            return;
          }
          data = this.consume(this._payloadLength);
          if (this._masked && (this._mask[0] | this._mask[1] | this._mask[2] | this._mask[3]) !== 0) {
            unmask(data, this._mask);
          }
        }
        if (this._opcode > 7) {
          this.controlMessage(data, cb);
          return;
        }
        if (this._compressed) {
          this._state = INFLATING;
          this.decompress(data, cb);
          return;
        }
        if (data.length) {
          this._messageLength = this._totalPayloadLength;
          this._fragments.push(data);
        }
        this.dataMessage(cb);
      }
      /**
       * Decompresses data.
       *
       * @param {Buffer} data Compressed data
       * @param {Function} cb Callback
       * @private
       */
      decompress(data, cb) {
        const perMessageDeflate = this._extensions[PerMessageDeflate.extensionName];
        perMessageDeflate.decompress(data, this._fin, (err, buf) => {
          if (err) return cb(err);
          if (buf.length) {
            this._messageLength += buf.length;
            if (this._messageLength > this._maxPayload && this._maxPayload > 0) {
              const error = this.createError(
                RangeError,
                "Max payload size exceeded",
                false,
                1009,
                "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH"
              );
              cb(error);
              return;
            }
            this._fragments.push(buf);
          }
          this.dataMessage(cb);
          if (this._state === GET_INFO) this.startLoop(cb);
        });
      }
      /**
       * Handles a data message.
       *
       * @param {Function} cb Callback
       * @private
       */
      dataMessage(cb) {
        if (!this._fin) {
          this._state = GET_INFO;
          return;
        }
        const messageLength = this._messageLength;
        const fragments = this._fragments;
        this._totalPayloadLength = 0;
        this._messageLength = 0;
        this._fragmented = 0;
        this._fragments = [];
        if (this._opcode === 2) {
          let data;
          if (this._binaryType === "nodebuffer") {
            data = concat(fragments, messageLength);
          } else if (this._binaryType === "arraybuffer") {
            data = toArrayBuffer(concat(fragments, messageLength));
          } else if (this._binaryType === "blob") {
            data = new Blob(fragments);
          } else {
            data = fragments;
          }
          if (this._allowSynchronousEvents) {
            this.emit("message", data, true);
            this._state = GET_INFO;
          } else {
            this._state = DEFER_EVENT;
            setImmediate(() => {
              this.emit("message", data, true);
              this._state = GET_INFO;
              this.startLoop(cb);
            });
          }
        } else {
          const buf = concat(fragments, messageLength);
          if (!this._skipUTF8Validation && !isValidUTF8(buf)) {
            const error = this.createError(
              Error,
              "invalid UTF-8 sequence",
              true,
              1007,
              "WS_ERR_INVALID_UTF8"
            );
            cb(error);
            return;
          }
          if (this._state === INFLATING || this._allowSynchronousEvents) {
            this.emit("message", buf, false);
            this._state = GET_INFO;
          } else {
            this._state = DEFER_EVENT;
            setImmediate(() => {
              this.emit("message", buf, false);
              this._state = GET_INFO;
              this.startLoop(cb);
            });
          }
        }
      }
      /**
       * Handles a control message.
       *
       * @param {Buffer} data Data to handle
       * @return {(Error|RangeError|undefined)} A possible error
       * @private
       */
      controlMessage(data, cb) {
        if (this._opcode === 8) {
          if (data.length === 0) {
            this._loop = false;
            this.emit("conclude", 1005, EMPTY_BUFFER);
            this.end();
          } else {
            const code = data.readUInt16BE(0);
            if (!isValidStatusCode(code)) {
              const error = this.createError(
                RangeError,
                `invalid status code ${code}`,
                true,
                1002,
                "WS_ERR_INVALID_CLOSE_CODE"
              );
              cb(error);
              return;
            }
            const buf = new FastBuffer(
              data.buffer,
              data.byteOffset + 2,
              data.length - 2
            );
            if (!this._skipUTF8Validation && !isValidUTF8(buf)) {
              const error = this.createError(
                Error,
                "invalid UTF-8 sequence",
                true,
                1007,
                "WS_ERR_INVALID_UTF8"
              );
              cb(error);
              return;
            }
            this._loop = false;
            this.emit("conclude", code, buf);
            this.end();
          }
          this._state = GET_INFO;
          return;
        }
        if (this._allowSynchronousEvents) {
          this.emit(this._opcode === 9 ? "ping" : "pong", data);
          this._state = GET_INFO;
        } else {
          this._state = DEFER_EVENT;
          setImmediate(() => {
            this.emit(this._opcode === 9 ? "ping" : "pong", data);
            this._state = GET_INFO;
            this.startLoop(cb);
          });
        }
      }
      /**
       * Builds an error object.
       *
       * @param {function(new:Error|RangeError)} ErrorCtor The error constructor
       * @param {String} message The error message
       * @param {Boolean} prefix Specifies whether or not to add a default prefix to
       *     `message`
       * @param {Number} statusCode The status code
       * @param {String} errorCode The exposed error code
       * @return {(Error|RangeError)} The error
       * @private
       */
      createError(ErrorCtor, message, prefix, statusCode, errorCode) {
        this._loop = false;
        this._errored = true;
        const err = new ErrorCtor(
          prefix ? `Invalid WebSocket frame: ${message}` : message
        );
        Error.captureStackTrace(err, this.createError);
        err.code = errorCode;
        err[kStatusCode] = statusCode;
        return err;
      }
    };
    module.exports = Receiver2;
  }
});

// node_modules/ws/lib/sender.js
var require_sender = __commonJS({
  "node_modules/ws/lib/sender.js"(exports, module) {
    "use strict";
    var { Duplex } = __require("stream");
    var { randomFillSync } = __require("crypto");
    var PerMessageDeflate = require_permessage_deflate();
    var { EMPTY_BUFFER, kWebSocket, NOOP } = require_constants();
    var { isBlob, isValidStatusCode } = require_validation();
    var { mask: applyMask, toBuffer } = require_buffer_util();
    var kByteLength = /* @__PURE__ */ Symbol("kByteLength");
    var maskBuffer = Buffer.alloc(4);
    var RANDOM_POOL_SIZE = 8 * 1024;
    var randomPool;
    var randomPoolPointer = RANDOM_POOL_SIZE;
    var DEFAULT = 0;
    var DEFLATING = 1;
    var GET_BLOB_DATA = 2;
    var Sender2 = class _Sender {
      /**
       * Creates a Sender instance.
       *
       * @param {Duplex} socket The connection socket
       * @param {Object} [extensions] An object containing the negotiated extensions
       * @param {Function} [generateMask] The function used to generate the masking
       *     key
       */
      constructor(socket, extensions, generateMask) {
        this._extensions = extensions || {};
        if (generateMask) {
          this._generateMask = generateMask;
          this._maskBuffer = Buffer.alloc(4);
        }
        this._socket = socket;
        this._firstFragment = true;
        this._compress = false;
        this._bufferedBytes = 0;
        this._queue = [];
        this._state = DEFAULT;
        this.onerror = NOOP;
        this[kWebSocket] = void 0;
      }
      /**
       * Frames a piece of data according to the HyBi WebSocket protocol.
       *
       * @param {(Buffer|String)} data The data to frame
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @return {(Buffer|String)[]} The framed data
       * @public
       */
      static frame(data, options) {
        let mask;
        let merge = false;
        let offset = 2;
        let skipMasking = false;
        if (options.mask) {
          mask = options.maskBuffer || maskBuffer;
          if (options.generateMask) {
            options.generateMask(mask);
          } else {
            if (randomPoolPointer === RANDOM_POOL_SIZE) {
              if (randomPool === void 0) {
                randomPool = Buffer.alloc(RANDOM_POOL_SIZE);
              }
              randomFillSync(randomPool, 0, RANDOM_POOL_SIZE);
              randomPoolPointer = 0;
            }
            mask[0] = randomPool[randomPoolPointer++];
            mask[1] = randomPool[randomPoolPointer++];
            mask[2] = randomPool[randomPoolPointer++];
            mask[3] = randomPool[randomPoolPointer++];
          }
          skipMasking = (mask[0] | mask[1] | mask[2] | mask[3]) === 0;
          offset = 6;
        }
        let dataLength;
        if (typeof data === "string") {
          if ((!options.mask || skipMasking) && options[kByteLength] !== void 0) {
            dataLength = options[kByteLength];
          } else {
            data = Buffer.from(data);
            dataLength = data.length;
          }
        } else {
          dataLength = data.length;
          merge = options.mask && options.readOnly && !skipMasking;
        }
        let payloadLength = dataLength;
        if (dataLength >= 65536) {
          offset += 8;
          payloadLength = 127;
        } else if (dataLength > 125) {
          offset += 2;
          payloadLength = 126;
        }
        const target = Buffer.allocUnsafe(merge ? dataLength + offset : offset);
        target[0] = options.fin ? options.opcode | 128 : options.opcode;
        if (options.rsv1) target[0] |= 64;
        target[1] = payloadLength;
        if (payloadLength === 126) {
          target.writeUInt16BE(dataLength, 2);
        } else if (payloadLength === 127) {
          target[2] = target[3] = 0;
          target.writeUIntBE(dataLength, 4, 6);
        }
        if (!options.mask) return [target, data];
        target[1] |= 128;
        target[offset - 4] = mask[0];
        target[offset - 3] = mask[1];
        target[offset - 2] = mask[2];
        target[offset - 1] = mask[3];
        if (skipMasking) return [target, data];
        if (merge) {
          applyMask(data, mask, target, offset, dataLength);
          return [target];
        }
        applyMask(data, mask, data, 0, dataLength);
        return [target, data];
      }
      /**
       * Sends a close message to the other peer.
       *
       * @param {Number} [code] The status code component of the body
       * @param {(String|Buffer)} [data] The message component of the body
       * @param {Boolean} [mask=false] Specifies whether or not to mask the message
       * @param {Function} [cb] Callback
       * @public
       */
      close(code, data, mask, cb) {
        let buf;
        if (code === void 0) {
          buf = EMPTY_BUFFER;
        } else if (typeof code !== "number" || !isValidStatusCode(code)) {
          throw new TypeError("First argument must be a valid error code number");
        } else if (data === void 0 || !data.length) {
          buf = Buffer.allocUnsafe(2);
          buf.writeUInt16BE(code, 0);
        } else {
          const length = Buffer.byteLength(data);
          if (length > 123) {
            throw new RangeError("The message must not be greater than 123 bytes");
          }
          buf = Buffer.allocUnsafe(2 + length);
          buf.writeUInt16BE(code, 0);
          if (typeof data === "string") {
            buf.write(data, 2);
          } else {
            buf.set(data, 2);
          }
        }
        const options = {
          [kByteLength]: buf.length,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 8,
          readOnly: false,
          rsv1: false
        };
        if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, buf, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(buf, options), cb);
        }
      }
      /**
       * Sends a ping message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Boolean} [mask=false] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback
       * @public
       */
      ping(data, mask, cb) {
        let byteLength2;
        let readOnly;
        if (typeof data === "string") {
          byteLength2 = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength2 = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength2 = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (byteLength2 > 125) {
          throw new RangeError("The data size must not be greater than 125 bytes");
        }
        const options = {
          [kByteLength]: byteLength2,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 9,
          readOnly,
          rsv1: false
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, false, options, cb]);
          } else {
            this.getBlobData(data, false, options, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(data, options), cb);
        }
      }
      /**
       * Sends a pong message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Boolean} [mask=false] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback
       * @public
       */
      pong(data, mask, cb) {
        let byteLength2;
        let readOnly;
        if (typeof data === "string") {
          byteLength2 = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength2 = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength2 = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (byteLength2 > 125) {
          throw new RangeError("The data size must not be greater than 125 bytes");
        }
        const options = {
          [kByteLength]: byteLength2,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 10,
          readOnly,
          rsv1: false
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, false, options, cb]);
          } else {
            this.getBlobData(data, false, options, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(data, options), cb);
        }
      }
      /**
       * Sends a data message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Object} options Options object
       * @param {Boolean} [options.binary=false] Specifies whether `data` is binary
       *     or text
       * @param {Boolean} [options.compress=false] Specifies whether or not to
       *     compress `data`
       * @param {Boolean} [options.fin=false] Specifies whether the fragment is the
       *     last one
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Function} [cb] Callback
       * @public
       */
      send(data, options, cb) {
        const perMessageDeflate = this._extensions[PerMessageDeflate.extensionName];
        let opcode = options.binary ? 2 : 1;
        let rsv1 = options.compress;
        let byteLength2;
        let readOnly;
        if (typeof data === "string") {
          byteLength2 = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength2 = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength2 = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (this._firstFragment) {
          this._firstFragment = false;
          if (rsv1 && perMessageDeflate && perMessageDeflate.params[perMessageDeflate._isServer ? "server_no_context_takeover" : "client_no_context_takeover"]) {
            rsv1 = byteLength2 >= perMessageDeflate._threshold;
          }
          this._compress = rsv1;
        } else {
          rsv1 = false;
          opcode = 0;
        }
        if (options.fin) this._firstFragment = true;
        const opts = {
          [kByteLength]: byteLength2,
          fin: options.fin,
          generateMask: this._generateMask,
          mask: options.mask,
          maskBuffer: this._maskBuffer,
          opcode,
          readOnly,
          rsv1
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, this._compress, opts, cb]);
          } else {
            this.getBlobData(data, this._compress, opts, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, this._compress, opts, cb]);
        } else {
          this.dispatch(data, this._compress, opts, cb);
        }
      }
      /**
       * Gets the contents of a blob as binary data.
       *
       * @param {Blob} blob The blob
       * @param {Boolean} [compress=false] Specifies whether or not to compress
       *     the data
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @param {Function} [cb] Callback
       * @private
       */
      getBlobData(blob, compress, options, cb) {
        this._bufferedBytes += options[kByteLength];
        this._state = GET_BLOB_DATA;
        blob.arrayBuffer().then((arrayBuffer) => {
          if (this._socket.destroyed) {
            const err = new Error(
              "The socket was closed while the blob was being read"
            );
            process.nextTick(callCallbacks, this, err, cb);
            return;
          }
          this._bufferedBytes -= options[kByteLength];
          const data = toBuffer(arrayBuffer);
          if (!compress) {
            this._state = DEFAULT;
            this.sendFrame(_Sender.frame(data, options), cb);
            this.dequeue();
          } else {
            this.dispatch(data, compress, options, cb);
          }
        }).catch((err) => {
          process.nextTick(onError, this, err, cb);
        });
      }
      /**
       * Dispatches a message.
       *
       * @param {(Buffer|String)} data The message to send
       * @param {Boolean} [compress=false] Specifies whether or not to compress
       *     `data`
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @param {Function} [cb] Callback
       * @private
       */
      dispatch(data, compress, options, cb) {
        if (!compress) {
          this.sendFrame(_Sender.frame(data, options), cb);
          return;
        }
        const perMessageDeflate = this._extensions[PerMessageDeflate.extensionName];
        this._bufferedBytes += options[kByteLength];
        this._state = DEFLATING;
        perMessageDeflate.compress(data, options.fin, (_, buf) => {
          if (this._socket.destroyed) {
            const err = new Error(
              "The socket was closed while data was being compressed"
            );
            callCallbacks(this, err, cb);
            return;
          }
          this._bufferedBytes -= options[kByteLength];
          this._state = DEFAULT;
          options.readOnly = false;
          this.sendFrame(_Sender.frame(buf, options), cb);
          this.dequeue();
        });
      }
      /**
       * Executes queued send operations.
       *
       * @private
       */
      dequeue() {
        while (this._state === DEFAULT && this._queue.length) {
          const params = this._queue.shift();
          this._bufferedBytes -= params[3][kByteLength];
          Reflect.apply(params[0], this, params.slice(1));
        }
      }
      /**
       * Enqueues a send operation.
       *
       * @param {Array} params Send operation parameters.
       * @private
       */
      enqueue(params) {
        this._bufferedBytes += params[3][kByteLength];
        this._queue.push(params);
      }
      /**
       * Sends a frame.
       *
       * @param {(Buffer | String)[]} list The frame to send
       * @param {Function} [cb] Callback
       * @private
       */
      sendFrame(list, cb) {
        if (list.length === 2) {
          this._socket.cork();
          this._socket.write(list[0]);
          this._socket.write(list[1], cb);
          this._socket.uncork();
        } else {
          this._socket.write(list[0], cb);
        }
      }
    };
    module.exports = Sender2;
    function callCallbacks(sender, err, cb) {
      if (typeof cb === "function") cb(err);
      for (let i = 0; i < sender._queue.length; i++) {
        const params = sender._queue[i];
        const callback = params[params.length - 1];
        if (typeof callback === "function") callback(err);
      }
    }
    function onError(sender, err, cb) {
      callCallbacks(sender, err, cb);
      sender.onerror(err);
    }
  }
});

// node_modules/ws/lib/event-target.js
var require_event_target = __commonJS({
  "node_modules/ws/lib/event-target.js"(exports, module) {
    "use strict";
    var { kForOnEventAttribute, kListener } = require_constants();
    var kCode = /* @__PURE__ */ Symbol("kCode");
    var kData = /* @__PURE__ */ Symbol("kData");
    var kError = /* @__PURE__ */ Symbol("kError");
    var kMessage = /* @__PURE__ */ Symbol("kMessage");
    var kReason = /* @__PURE__ */ Symbol("kReason");
    var kTarget = /* @__PURE__ */ Symbol("kTarget");
    var kType = /* @__PURE__ */ Symbol("kType");
    var kWasClean = /* @__PURE__ */ Symbol("kWasClean");
    var Event = class {
      /**
       * Create a new `Event`.
       *
       * @param {String} type The name of the event
       * @throws {TypeError} If the `type` argument is not specified
       */
      constructor(type) {
        this[kTarget] = null;
        this[kType] = type;
      }
      /**
       * @type {*}
       */
      get target() {
        return this[kTarget];
      }
      /**
       * @type {String}
       */
      get type() {
        return this[kType];
      }
    };
    Object.defineProperty(Event.prototype, "target", { enumerable: true });
    Object.defineProperty(Event.prototype, "type", { enumerable: true });
    var CloseEvent = class extends Event {
      /**
       * Create a new `CloseEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {Number} [options.code=0] The status code explaining why the
       *     connection was closed
       * @param {String} [options.reason=''] A human-readable string explaining why
       *     the connection was closed
       * @param {Boolean} [options.wasClean=false] Indicates whether or not the
       *     connection was cleanly closed
       */
      constructor(type, options = {}) {
        super(type);
        this[kCode] = options.code === void 0 ? 0 : options.code;
        this[kReason] = options.reason === void 0 ? "" : options.reason;
        this[kWasClean] = options.wasClean === void 0 ? false : options.wasClean;
      }
      /**
       * @type {Number}
       */
      get code() {
        return this[kCode];
      }
      /**
       * @type {String}
       */
      get reason() {
        return this[kReason];
      }
      /**
       * @type {Boolean}
       */
      get wasClean() {
        return this[kWasClean];
      }
    };
    Object.defineProperty(CloseEvent.prototype, "code", { enumerable: true });
    Object.defineProperty(CloseEvent.prototype, "reason", { enumerable: true });
    Object.defineProperty(CloseEvent.prototype, "wasClean", { enumerable: true });
    var ErrorEvent = class extends Event {
      /**
       * Create a new `ErrorEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {*} [options.error=null] The error that generated this event
       * @param {String} [options.message=''] The error message
       */
      constructor(type, options = {}) {
        super(type);
        this[kError] = options.error === void 0 ? null : options.error;
        this[kMessage] = options.message === void 0 ? "" : options.message;
      }
      /**
       * @type {*}
       */
      get error() {
        return this[kError];
      }
      /**
       * @type {String}
       */
      get message() {
        return this[kMessage];
      }
    };
    Object.defineProperty(ErrorEvent.prototype, "error", { enumerable: true });
    Object.defineProperty(ErrorEvent.prototype, "message", { enumerable: true });
    var MessageEvent2 = class extends Event {
      /**
       * Create a new `MessageEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {*} [options.data=null] The message content
       */
      constructor(type, options = {}) {
        super(type);
        this[kData] = options.data === void 0 ? null : options.data;
      }
      /**
       * @type {*}
       */
      get data() {
        return this[kData];
      }
    };
    Object.defineProperty(MessageEvent2.prototype, "data", { enumerable: true });
    var EventTarget = {
      /**
       * Register an event listener.
       *
       * @param {String} type A string representing the event type to listen for
       * @param {(Function|Object)} handler The listener to add
       * @param {Object} [options] An options object specifies characteristics about
       *     the event listener
       * @param {Boolean} [options.once=false] A `Boolean` indicating that the
       *     listener should be invoked at most once after being added. If `true`,
       *     the listener would be automatically removed when invoked.
       * @public
       */
      addEventListener(type, handler, options = {}) {
        for (const listener of this.listeners(type)) {
          if (!options[kForOnEventAttribute] && listener[kListener] === handler && !listener[kForOnEventAttribute]) {
            return;
          }
        }
        let wrapper;
        if (type === "message") {
          wrapper = function onMessage(data, isBinary) {
            const event = new MessageEvent2("message", {
              data: isBinary ? data : data.toString()
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "close") {
          wrapper = function onClose(code, message) {
            const event = new CloseEvent("close", {
              code,
              reason: message.toString(),
              wasClean: this._closeFrameReceived && this._closeFrameSent
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "error") {
          wrapper = function onError(error) {
            const event = new ErrorEvent("error", {
              error,
              message: error.message
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "open") {
          wrapper = function onOpen() {
            const event = new Event("open");
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else {
          return;
        }
        wrapper[kForOnEventAttribute] = !!options[kForOnEventAttribute];
        wrapper[kListener] = handler;
        if (options.once) {
          this.once(type, wrapper);
        } else {
          this.on(type, wrapper);
        }
      },
      /**
       * Remove an event listener.
       *
       * @param {String} type A string representing the event type to remove
       * @param {(Function|Object)} handler The listener to remove
       * @public
       */
      removeEventListener(type, handler) {
        for (const listener of this.listeners(type)) {
          if (listener[kListener] === handler && !listener[kForOnEventAttribute]) {
            this.removeListener(type, listener);
            break;
          }
        }
      }
    };
    module.exports = {
      CloseEvent,
      ErrorEvent,
      Event,
      EventTarget,
      MessageEvent: MessageEvent2
    };
    function callListener(listener, thisArg, event) {
      if (typeof listener === "object" && listener.handleEvent) {
        listener.handleEvent.call(listener, event);
      } else {
        listener.call(thisArg, event);
      }
    }
  }
});

// node_modules/ws/lib/extension.js
var require_extension = __commonJS({
  "node_modules/ws/lib/extension.js"(exports, module) {
    "use strict";
    var { tokenChars } = require_validation();
    function push(dest, name, elem) {
      if (dest[name] === void 0) dest[name] = [elem];
      else dest[name].push(elem);
    }
    function parse(header) {
      const offers = /* @__PURE__ */ Object.create(null);
      let params = /* @__PURE__ */ Object.create(null);
      let mustUnescape = false;
      let isEscaping = false;
      let inQuotes = false;
      let extensionName;
      let paramName;
      let start = -1;
      let code = -1;
      let end = -1;
      let i = 0;
      for (; i < header.length; i++) {
        code = header.charCodeAt(i);
        if (extensionName === void 0) {
          if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (i !== 0 && (code === 32 || code === 9)) {
            if (end === -1 && start !== -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            const name = header.slice(start, end);
            if (code === 44) {
              push(offers, name, params);
              params = /* @__PURE__ */ Object.create(null);
            } else {
              extensionName = name;
            }
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        } else if (paramName === void 0) {
          if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (code === 32 || code === 9) {
            if (end === -1 && start !== -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            push(params, header.slice(start, end), true);
            if (code === 44) {
              push(offers, extensionName, params);
              params = /* @__PURE__ */ Object.create(null);
              extensionName = void 0;
            }
            start = end = -1;
          } else if (code === 61 && start !== -1 && end === -1) {
            paramName = header.slice(start, i);
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        } else {
          if (isEscaping) {
            if (tokenChars[code] !== 1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (start === -1) start = i;
            else if (!mustUnescape) mustUnescape = true;
            isEscaping = false;
          } else if (inQuotes) {
            if (tokenChars[code] === 1) {
              if (start === -1) start = i;
            } else if (code === 34 && start !== -1) {
              inQuotes = false;
              end = i;
            } else if (code === 92) {
              isEscaping = true;
            } else {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
          } else if (code === 34 && header.charCodeAt(i - 1) === 61) {
            inQuotes = true;
          } else if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (start !== -1 && (code === 32 || code === 9)) {
            if (end === -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            let value = header.slice(start, end);
            if (mustUnescape) {
              value = value.replace(/\\/g, "");
              mustUnescape = false;
            }
            push(params, paramName, value);
            if (code === 44) {
              push(offers, extensionName, params);
              params = /* @__PURE__ */ Object.create(null);
              extensionName = void 0;
            }
            paramName = void 0;
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        }
      }
      if (start === -1 || inQuotes || code === 32 || code === 9) {
        throw new SyntaxError("Unexpected end of input");
      }
      if (end === -1) end = i;
      const token = header.slice(start, end);
      if (extensionName === void 0) {
        push(offers, token, params);
      } else {
        if (paramName === void 0) {
          push(params, token, true);
        } else if (mustUnescape) {
          push(params, paramName, token.replace(/\\/g, ""));
        } else {
          push(params, paramName, token);
        }
        push(offers, extensionName, params);
      }
      return offers;
    }
    function format(extensions) {
      return Object.keys(extensions).map((extension) => {
        let configurations = extensions[extension];
        if (!Array.isArray(configurations)) configurations = [configurations];
        return configurations.map((params) => {
          return [extension].concat(
            Object.keys(params).map((k) => {
              let values = params[k];
              if (!Array.isArray(values)) values = [values];
              return values.map((v) => v === true ? k : `${k}=${v}`).join("; ");
            })
          ).join("; ");
        }).join(", ");
      }).join(", ");
    }
    module.exports = { format, parse };
  }
});

// node_modules/ws/lib/websocket.js
var require_websocket = __commonJS({
  "node_modules/ws/lib/websocket.js"(exports, module) {
    "use strict";
    var EventEmitter = __require("events");
    var https = __require("https");
    var http3 = __require("http");
    var net4 = __require("net");
    var tls = __require("tls");
    var { randomBytes, createHash } = __require("crypto");
    var { Duplex, Readable } = __require("stream");
    var { URL: URL2 } = __require("url");
    var PerMessageDeflate = require_permessage_deflate();
    var Receiver2 = require_receiver();
    var Sender2 = require_sender();
    var { isBlob } = require_validation();
    var {
      BINARY_TYPES,
      EMPTY_BUFFER,
      GUID,
      kForOnEventAttribute,
      kListener,
      kStatusCode,
      kWebSocket,
      NOOP
    } = require_constants();
    var {
      EventTarget: { addEventListener: addEventListener2, removeEventListener: removeEventListener2 }
    } = require_event_target();
    var { format, parse } = require_extension();
    var { toBuffer } = require_buffer_util();
    var closeTimeout = 30 * 1e3;
    var kAborted = /* @__PURE__ */ Symbol("kAborted");
    var protocolVersions = [8, 13];
    var readyStates = ["CONNECTING", "OPEN", "CLOSING", "CLOSED"];
    var subprotocolRegex = /^[!#$%&'*+\-.0-9A-Z^_`|a-z~]+$/;
    var WebSocket2 = class _WebSocket extends EventEmitter {
      /**
       * Create a new `WebSocket`.
       *
       * @param {(String|URL)} address The URL to which to connect
       * @param {(String|String[])} [protocols] The subprotocols
       * @param {Object} [options] Connection options
       */
      constructor(address, protocols, options) {
        super();
        this._binaryType = BINARY_TYPES[0];
        this._closeCode = 1006;
        this._closeFrameReceived = false;
        this._closeFrameSent = false;
        this._closeMessage = EMPTY_BUFFER;
        this._closeTimer = null;
        this._errorEmitted = false;
        this._extensions = {};
        this._paused = false;
        this._protocol = "";
        this._readyState = _WebSocket.CONNECTING;
        this._receiver = null;
        this._sender = null;
        this._socket = null;
        if (address !== null) {
          this._bufferedAmount = 0;
          this._isServer = false;
          this._redirects = 0;
          if (protocols === void 0) {
            protocols = [];
          } else if (!Array.isArray(protocols)) {
            if (typeof protocols === "object" && protocols !== null) {
              options = protocols;
              protocols = [];
            } else {
              protocols = [protocols];
            }
          }
          initAsClient(this, address, protocols, options);
        } else {
          this._autoPong = options.autoPong;
          this._isServer = true;
        }
      }
      /**
       * For historical reasons, the custom "nodebuffer" type is used by the default
       * instead of "blob".
       *
       * @type {String}
       */
      get binaryType() {
        return this._binaryType;
      }
      set binaryType(type) {
        if (!BINARY_TYPES.includes(type)) return;
        this._binaryType = type;
        if (this._receiver) this._receiver._binaryType = type;
      }
      /**
       * @type {Number}
       */
      get bufferedAmount() {
        if (!this._socket) return this._bufferedAmount;
        return this._socket._writableState.length + this._sender._bufferedBytes;
      }
      /**
       * @type {String}
       */
      get extensions() {
        return Object.keys(this._extensions).join();
      }
      /**
       * @type {Boolean}
       */
      get isPaused() {
        return this._paused;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onclose() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onerror() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onopen() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onmessage() {
        return null;
      }
      /**
       * @type {String}
       */
      get protocol() {
        return this._protocol;
      }
      /**
       * @type {Number}
       */
      get readyState() {
        return this._readyState;
      }
      /**
       * @type {String}
       */
      get url() {
        return this._url;
      }
      /**
       * Set up the socket and the internal resources.
       *
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Object} options Options object
       * @param {Boolean} [options.allowSynchronousEvents=false] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Number} [options.maxPayload=0] The maximum allowed message size
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       * @private
       */
      setSocket(socket, head, options) {
        const receiver = new Receiver2({
          allowSynchronousEvents: options.allowSynchronousEvents,
          binaryType: this.binaryType,
          extensions: this._extensions,
          isServer: this._isServer,
          maxPayload: options.maxPayload,
          skipUTF8Validation: options.skipUTF8Validation
        });
        const sender = new Sender2(socket, this._extensions, options.generateMask);
        this._receiver = receiver;
        this._sender = sender;
        this._socket = socket;
        receiver[kWebSocket] = this;
        sender[kWebSocket] = this;
        socket[kWebSocket] = this;
        receiver.on("conclude", receiverOnConclude);
        receiver.on("drain", receiverOnDrain);
        receiver.on("error", receiverOnError);
        receiver.on("message", receiverOnMessage);
        receiver.on("ping", receiverOnPing);
        receiver.on("pong", receiverOnPong);
        sender.onerror = senderOnError;
        if (socket.setTimeout) socket.setTimeout(0);
        if (socket.setNoDelay) socket.setNoDelay();
        if (head.length > 0) socket.unshift(head);
        socket.on("close", socketOnClose);
        socket.on("data", socketOnData);
        socket.on("end", socketOnEnd);
        socket.on("error", socketOnError);
        this._readyState = _WebSocket.OPEN;
        this.emit("open");
      }
      /**
       * Emit the `'close'` event.
       *
       * @private
       */
      emitClose() {
        if (!this._socket) {
          this._readyState = _WebSocket.CLOSED;
          this.emit("close", this._closeCode, this._closeMessage);
          return;
        }
        if (this._extensions[PerMessageDeflate.extensionName]) {
          this._extensions[PerMessageDeflate.extensionName].cleanup();
        }
        this._receiver.removeAllListeners();
        this._readyState = _WebSocket.CLOSED;
        this.emit("close", this._closeCode, this._closeMessage);
      }
      /**
       * Start a closing handshake.
       *
       *          +----------+   +-----------+   +----------+
       *     - - -|ws.close()|-->|close frame|-->|ws.close()|- - -
       *    |     +----------+   +-----------+   +----------+     |
       *          +----------+   +-----------+         |
       * CLOSING  |ws.close()|<--|close frame|<--+-----+       CLOSING
       *          +----------+   +-----------+   |
       *    |           |                        |   +---+        |
       *                +------------------------+-->|fin| - - - -
       *    |         +---+                      |   +---+
       *     - - - - -|fin|<---------------------+
       *              +---+
       *
       * @param {Number} [code] Status code explaining why the connection is closing
       * @param {(String|Buffer)} [data] The reason why the connection is
       *     closing
       * @public
       */
      close(code, data) {
        if (this.readyState === _WebSocket.CLOSED) return;
        if (this.readyState === _WebSocket.CONNECTING) {
          const msg = "WebSocket was closed before the connection was established";
          abortHandshake(this, this._req, msg);
          return;
        }
        if (this.readyState === _WebSocket.CLOSING) {
          if (this._closeFrameSent && (this._closeFrameReceived || this._receiver._writableState.errorEmitted)) {
            this._socket.end();
          }
          return;
        }
        this._readyState = _WebSocket.CLOSING;
        this._sender.close(code, data, !this._isServer, (err) => {
          if (err) return;
          this._closeFrameSent = true;
          if (this._closeFrameReceived || this._receiver._writableState.errorEmitted) {
            this._socket.end();
          }
        });
        setCloseTimer(this);
      }
      /**
       * Pause the socket.
       *
       * @public
       */
      pause() {
        if (this.readyState === _WebSocket.CONNECTING || this.readyState === _WebSocket.CLOSED) {
          return;
        }
        this._paused = true;
        this._socket.pause();
      }
      /**
       * Send a ping.
       *
       * @param {*} [data] The data to send
       * @param {Boolean} [mask] Indicates whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when the ping is sent
       * @public
       */
      ping(data, mask, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof data === "function") {
          cb = data;
          data = mask = void 0;
        } else if (typeof mask === "function") {
          cb = mask;
          mask = void 0;
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        if (mask === void 0) mask = !this._isServer;
        this._sender.ping(data || EMPTY_BUFFER, mask, cb);
      }
      /**
       * Send a pong.
       *
       * @param {*} [data] The data to send
       * @param {Boolean} [mask] Indicates whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when the pong is sent
       * @public
       */
      pong(data, mask, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof data === "function") {
          cb = data;
          data = mask = void 0;
        } else if (typeof mask === "function") {
          cb = mask;
          mask = void 0;
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        if (mask === void 0) mask = !this._isServer;
        this._sender.pong(data || EMPTY_BUFFER, mask, cb);
      }
      /**
       * Resume the socket.
       *
       * @public
       */
      resume() {
        if (this.readyState === _WebSocket.CONNECTING || this.readyState === _WebSocket.CLOSED) {
          return;
        }
        this._paused = false;
        if (!this._receiver._writableState.needDrain) this._socket.resume();
      }
      /**
       * Send a data message.
       *
       * @param {*} data The message to send
       * @param {Object} [options] Options object
       * @param {Boolean} [options.binary] Specifies whether `data` is binary or
       *     text
       * @param {Boolean} [options.compress] Specifies whether or not to compress
       *     `data`
       * @param {Boolean} [options.fin=true] Specifies whether the fragment is the
       *     last one
       * @param {Boolean} [options.mask] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when data is written out
       * @public
       */
      send(data, options, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof options === "function") {
          cb = options;
          options = {};
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        const opts = {
          binary: typeof data !== "string",
          mask: !this._isServer,
          compress: true,
          fin: true,
          ...options
        };
        if (!this._extensions[PerMessageDeflate.extensionName]) {
          opts.compress = false;
        }
        this._sender.send(data || EMPTY_BUFFER, opts, cb);
      }
      /**
       * Forcibly close the connection.
       *
       * @public
       */
      terminate() {
        if (this.readyState === _WebSocket.CLOSED) return;
        if (this.readyState === _WebSocket.CONNECTING) {
          const msg = "WebSocket was closed before the connection was established";
          abortHandshake(this, this._req, msg);
          return;
        }
        if (this._socket) {
          this._readyState = _WebSocket.CLOSING;
          this._socket.destroy();
        }
      }
    };
    Object.defineProperty(WebSocket2, "CONNECTING", {
      enumerable: true,
      value: readyStates.indexOf("CONNECTING")
    });
    Object.defineProperty(WebSocket2.prototype, "CONNECTING", {
      enumerable: true,
      value: readyStates.indexOf("CONNECTING")
    });
    Object.defineProperty(WebSocket2, "OPEN", {
      enumerable: true,
      value: readyStates.indexOf("OPEN")
    });
    Object.defineProperty(WebSocket2.prototype, "OPEN", {
      enumerable: true,
      value: readyStates.indexOf("OPEN")
    });
    Object.defineProperty(WebSocket2, "CLOSING", {
      enumerable: true,
      value: readyStates.indexOf("CLOSING")
    });
    Object.defineProperty(WebSocket2.prototype, "CLOSING", {
      enumerable: true,
      value: readyStates.indexOf("CLOSING")
    });
    Object.defineProperty(WebSocket2, "CLOSED", {
      enumerable: true,
      value: readyStates.indexOf("CLOSED")
    });
    Object.defineProperty(WebSocket2.prototype, "CLOSED", {
      enumerable: true,
      value: readyStates.indexOf("CLOSED")
    });
    [
      "binaryType",
      "bufferedAmount",
      "extensions",
      "isPaused",
      "protocol",
      "readyState",
      "url"
    ].forEach((property) => {
      Object.defineProperty(WebSocket2.prototype, property, { enumerable: true });
    });
    ["open", "error", "close", "message"].forEach((method) => {
      Object.defineProperty(WebSocket2.prototype, `on${method}`, {
        enumerable: true,
        get() {
          for (const listener of this.listeners(method)) {
            if (listener[kForOnEventAttribute]) return listener[kListener];
          }
          return null;
        },
        set(handler) {
          for (const listener of this.listeners(method)) {
            if (listener[kForOnEventAttribute]) {
              this.removeListener(method, listener);
              break;
            }
          }
          if (typeof handler !== "function") return;
          this.addEventListener(method, handler, {
            [kForOnEventAttribute]: true
          });
        }
      });
    });
    WebSocket2.prototype.addEventListener = addEventListener2;
    WebSocket2.prototype.removeEventListener = removeEventListener2;
    module.exports = WebSocket2;
    function initAsClient(websocket, address, protocols, options) {
      const opts = {
        allowSynchronousEvents: true,
        autoPong: true,
        protocolVersion: protocolVersions[1],
        maxPayload: 100 * 1024 * 1024,
        skipUTF8Validation: false,
        perMessageDeflate: true,
        followRedirects: false,
        maxRedirects: 10,
        ...options,
        socketPath: void 0,
        hostname: void 0,
        protocol: void 0,
        timeout: void 0,
        method: "GET",
        host: void 0,
        path: void 0,
        port: void 0
      };
      websocket._autoPong = opts.autoPong;
      if (!protocolVersions.includes(opts.protocolVersion)) {
        throw new RangeError(
          `Unsupported protocol version: ${opts.protocolVersion} (supported versions: ${protocolVersions.join(", ")})`
        );
      }
      let parsedUrl;
      if (address instanceof URL2) {
        parsedUrl = address;
      } else {
        try {
          parsedUrl = new URL2(address);
        } catch (e) {
          throw new SyntaxError(`Invalid URL: ${address}`);
        }
      }
      if (parsedUrl.protocol === "http:") {
        parsedUrl.protocol = "ws:";
      } else if (parsedUrl.protocol === "https:") {
        parsedUrl.protocol = "wss:";
      }
      websocket._url = parsedUrl.href;
      const isSecure = parsedUrl.protocol === "wss:";
      const isIpcUrl = parsedUrl.protocol === "ws+unix:";
      let invalidUrlMessage;
      if (parsedUrl.protocol !== "ws:" && !isSecure && !isIpcUrl) {
        invalidUrlMessage = `The URL's protocol must be one of "ws:", "wss:", "http:", "https:", or "ws+unix:"`;
      } else if (isIpcUrl && !parsedUrl.pathname) {
        invalidUrlMessage = "The URL's pathname is empty";
      } else if (parsedUrl.hash) {
        invalidUrlMessage = "The URL contains a fragment identifier";
      }
      if (invalidUrlMessage) {
        const err = new SyntaxError(invalidUrlMessage);
        if (websocket._redirects === 0) {
          throw err;
        } else {
          emitErrorAndClose(websocket, err);
          return;
        }
      }
      const defaultPort = isSecure ? 443 : 80;
      const key = randomBytes(16).toString("base64");
      const request = isSecure ? https.request : http3.request;
      const protocolSet = /* @__PURE__ */ new Set();
      let perMessageDeflate;
      opts.createConnection = opts.createConnection || (isSecure ? tlsConnect : netConnect);
      opts.defaultPort = opts.defaultPort || defaultPort;
      opts.port = parsedUrl.port || defaultPort;
      opts.host = parsedUrl.hostname.startsWith("[") ? parsedUrl.hostname.slice(1, -1) : parsedUrl.hostname;
      opts.headers = {
        ...opts.headers,
        "Sec-WebSocket-Version": opts.protocolVersion,
        "Sec-WebSocket-Key": key,
        Connection: "Upgrade",
        Upgrade: "websocket"
      };
      opts.path = parsedUrl.pathname + parsedUrl.search;
      opts.timeout = opts.handshakeTimeout;
      if (opts.perMessageDeflate) {
        perMessageDeflate = new PerMessageDeflate(
          opts.perMessageDeflate !== true ? opts.perMessageDeflate : {},
          false,
          opts.maxPayload
        );
        opts.headers["Sec-WebSocket-Extensions"] = format({
          [PerMessageDeflate.extensionName]: perMessageDeflate.offer()
        });
      }
      if (protocols.length) {
        for (const protocol of protocols) {
          if (typeof protocol !== "string" || !subprotocolRegex.test(protocol) || protocolSet.has(protocol)) {
            throw new SyntaxError(
              "An invalid or duplicated subprotocol was specified"
            );
          }
          protocolSet.add(protocol);
        }
        opts.headers["Sec-WebSocket-Protocol"] = protocols.join(",");
      }
      if (opts.origin) {
        if (opts.protocolVersion < 13) {
          opts.headers["Sec-WebSocket-Origin"] = opts.origin;
        } else {
          opts.headers.Origin = opts.origin;
        }
      }
      if (parsedUrl.username || parsedUrl.password) {
        opts.auth = `${parsedUrl.username}:${parsedUrl.password}`;
      }
      if (isIpcUrl) {
        const parts = opts.path.split(":");
        opts.socketPath = parts[0];
        opts.path = parts[1];
      }
      let req;
      if (opts.followRedirects) {
        if (websocket._redirects === 0) {
          websocket._originalIpc = isIpcUrl;
          websocket._originalSecure = isSecure;
          websocket._originalHostOrSocketPath = isIpcUrl ? opts.socketPath : parsedUrl.host;
          const headers = options && options.headers;
          options = { ...options, headers: {} };
          if (headers) {
            for (const [key2, value] of Object.entries(headers)) {
              options.headers[key2.toLowerCase()] = value;
            }
          }
        } else if (websocket.listenerCount("redirect") === 0) {
          const isSameHost = isIpcUrl ? websocket._originalIpc ? opts.socketPath === websocket._originalHostOrSocketPath : false : websocket._originalIpc ? false : parsedUrl.host === websocket._originalHostOrSocketPath;
          if (!isSameHost || websocket._originalSecure && !isSecure) {
            delete opts.headers.authorization;
            delete opts.headers.cookie;
            if (!isSameHost) delete opts.headers.host;
            opts.auth = void 0;
          }
        }
        if (opts.auth && !options.headers.authorization) {
          options.headers.authorization = "Basic " + Buffer.from(opts.auth).toString("base64");
        }
        req = websocket._req = request(opts);
        if (websocket._redirects) {
          websocket.emit("redirect", websocket.url, req);
        }
      } else {
        req = websocket._req = request(opts);
      }
      if (opts.timeout) {
        req.on("timeout", () => {
          abortHandshake(websocket, req, "Opening handshake has timed out");
        });
      }
      req.on("error", (err) => {
        if (req === null || req[kAborted]) return;
        req = websocket._req = null;
        emitErrorAndClose(websocket, err);
      });
      req.on("response", (res) => {
        const location = res.headers.location;
        const statusCode = res.statusCode;
        if (location && opts.followRedirects && statusCode >= 300 && statusCode < 400) {
          if (++websocket._redirects > opts.maxRedirects) {
            abortHandshake(websocket, req, "Maximum redirects exceeded");
            return;
          }
          req.abort();
          let addr;
          try {
            addr = new URL2(location, address);
          } catch (e) {
            const err = new SyntaxError(`Invalid URL: ${location}`);
            emitErrorAndClose(websocket, err);
            return;
          }
          initAsClient(websocket, addr, protocols, options);
        } else if (!websocket.emit("unexpected-response", req, res)) {
          abortHandshake(
            websocket,
            req,
            `Unexpected server response: ${res.statusCode}`
          );
        }
      });
      req.on("upgrade", (res, socket, head) => {
        websocket.emit("upgrade", res);
        if (websocket.readyState !== WebSocket2.CONNECTING) return;
        req = websocket._req = null;
        const upgrade = res.headers.upgrade;
        if (upgrade === void 0 || upgrade.toLowerCase() !== "websocket") {
          abortHandshake(websocket, socket, "Invalid Upgrade header");
          return;
        }
        const digest = createHash("sha1").update(key + GUID).digest("base64");
        if (res.headers["sec-websocket-accept"] !== digest) {
          abortHandshake(websocket, socket, "Invalid Sec-WebSocket-Accept header");
          return;
        }
        const serverProt = res.headers["sec-websocket-protocol"];
        let protError;
        if (serverProt !== void 0) {
          if (!protocolSet.size) {
            protError = "Server sent a subprotocol but none was requested";
          } else if (!protocolSet.has(serverProt)) {
            protError = "Server sent an invalid subprotocol";
          }
        } else if (protocolSet.size) {
          protError = "Server sent no subprotocol";
        }
        if (protError) {
          abortHandshake(websocket, socket, protError);
          return;
        }
        if (serverProt) websocket._protocol = serverProt;
        const secWebSocketExtensions = res.headers["sec-websocket-extensions"];
        if (secWebSocketExtensions !== void 0) {
          if (!perMessageDeflate) {
            const message = "Server sent a Sec-WebSocket-Extensions header but no extension was requested";
            abortHandshake(websocket, socket, message);
            return;
          }
          let extensions;
          try {
            extensions = parse(secWebSocketExtensions);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Extensions header";
            abortHandshake(websocket, socket, message);
            return;
          }
          const extensionNames = Object.keys(extensions);
          if (extensionNames.length !== 1 || extensionNames[0] !== PerMessageDeflate.extensionName) {
            const message = "Server indicated an extension that was not requested";
            abortHandshake(websocket, socket, message);
            return;
          }
          try {
            perMessageDeflate.accept(extensions[PerMessageDeflate.extensionName]);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Extensions header";
            abortHandshake(websocket, socket, message);
            return;
          }
          websocket._extensions[PerMessageDeflate.extensionName] = perMessageDeflate;
        }
        websocket.setSocket(socket, head, {
          allowSynchronousEvents: opts.allowSynchronousEvents,
          generateMask: opts.generateMask,
          maxPayload: opts.maxPayload,
          skipUTF8Validation: opts.skipUTF8Validation
        });
      });
      if (opts.finishRequest) {
        opts.finishRequest(req, websocket);
      } else {
        req.end();
      }
    }
    function emitErrorAndClose(websocket, err) {
      websocket._readyState = WebSocket2.CLOSING;
      websocket._errorEmitted = true;
      websocket.emit("error", err);
      websocket.emitClose();
    }
    function netConnect(options) {
      options.path = options.socketPath;
      return net4.connect(options);
    }
    function tlsConnect(options) {
      options.path = void 0;
      if (!options.servername && options.servername !== "") {
        options.servername = net4.isIP(options.host) ? "" : options.host;
      }
      return tls.connect(options);
    }
    function abortHandshake(websocket, stream, message) {
      websocket._readyState = WebSocket2.CLOSING;
      const err = new Error(message);
      Error.captureStackTrace(err, abortHandshake);
      if (stream.setHeader) {
        stream[kAborted] = true;
        stream.abort();
        if (stream.socket && !stream.socket.destroyed) {
          stream.socket.destroy();
        }
        process.nextTick(emitErrorAndClose, websocket, err);
      } else {
        stream.destroy(err);
        stream.once("error", websocket.emit.bind(websocket, "error"));
        stream.once("close", websocket.emitClose.bind(websocket));
      }
    }
    function sendAfterClose(websocket, data, cb) {
      if (data) {
        const length = isBlob(data) ? data.size : toBuffer(data).length;
        if (websocket._socket) websocket._sender._bufferedBytes += length;
        else websocket._bufferedAmount += length;
      }
      if (cb) {
        const err = new Error(
          `WebSocket is not open: readyState ${websocket.readyState} (${readyStates[websocket.readyState]})`
        );
        process.nextTick(cb, err);
      }
    }
    function receiverOnConclude(code, reason) {
      const websocket = this[kWebSocket];
      websocket._closeFrameReceived = true;
      websocket._closeMessage = reason;
      websocket._closeCode = code;
      if (websocket._socket[kWebSocket] === void 0) return;
      websocket._socket.removeListener("data", socketOnData);
      process.nextTick(resume, websocket._socket);
      if (code === 1005) websocket.close();
      else websocket.close(code, reason);
    }
    function receiverOnDrain() {
      const websocket = this[kWebSocket];
      if (!websocket.isPaused) websocket._socket.resume();
    }
    function receiverOnError(err) {
      const websocket = this[kWebSocket];
      if (websocket._socket[kWebSocket] !== void 0) {
        websocket._socket.removeListener("data", socketOnData);
        process.nextTick(resume, websocket._socket);
        websocket.close(err[kStatusCode]);
      }
      if (!websocket._errorEmitted) {
        websocket._errorEmitted = true;
        websocket.emit("error", err);
      }
    }
    function receiverOnFinish() {
      this[kWebSocket].emitClose();
    }
    function receiverOnMessage(data, isBinary) {
      this[kWebSocket].emit("message", data, isBinary);
    }
    function receiverOnPing(data) {
      const websocket = this[kWebSocket];
      if (websocket._autoPong) websocket.pong(data, !this._isServer, NOOP);
      websocket.emit("ping", data);
    }
    function receiverOnPong(data) {
      this[kWebSocket].emit("pong", data);
    }
    function resume(stream) {
      stream.resume();
    }
    function senderOnError(err) {
      const websocket = this[kWebSocket];
      if (websocket.readyState === WebSocket2.CLOSED) return;
      if (websocket.readyState === WebSocket2.OPEN) {
        websocket._readyState = WebSocket2.CLOSING;
        setCloseTimer(websocket);
      }
      this._socket.end();
      if (!websocket._errorEmitted) {
        websocket._errorEmitted = true;
        websocket.emit("error", err);
      }
    }
    function setCloseTimer(websocket) {
      websocket._closeTimer = setTimeout(
        websocket._socket.destroy.bind(websocket._socket),
        closeTimeout
      );
    }
    function socketOnClose() {
      const websocket = this[kWebSocket];
      this.removeListener("close", socketOnClose);
      this.removeListener("data", socketOnData);
      this.removeListener("end", socketOnEnd);
      websocket._readyState = WebSocket2.CLOSING;
      let chunk;
      if (!this._readableState.endEmitted && !websocket._closeFrameReceived && !websocket._receiver._writableState.errorEmitted && (chunk = websocket._socket.read()) !== null) {
        websocket._receiver.write(chunk);
      }
      websocket._receiver.end();
      this[kWebSocket] = void 0;
      clearTimeout(websocket._closeTimer);
      if (websocket._receiver._writableState.finished || websocket._receiver._writableState.errorEmitted) {
        websocket.emitClose();
      } else {
        websocket._receiver.on("error", receiverOnFinish);
        websocket._receiver.on("finish", receiverOnFinish);
      }
    }
    function socketOnData(chunk) {
      if (!this[kWebSocket]._receiver.write(chunk)) {
        this.pause();
      }
    }
    function socketOnEnd() {
      const websocket = this[kWebSocket];
      websocket._readyState = WebSocket2.CLOSING;
      websocket._receiver.end();
      this.end();
    }
    function socketOnError() {
      const websocket = this[kWebSocket];
      this.removeListener("error", socketOnError);
      this.on("error", NOOP);
      if (websocket) {
        websocket._readyState = WebSocket2.CLOSING;
        this.destroy();
      }
    }
  }
});

// node_modules/ws/lib/stream.js
var require_stream = __commonJS({
  "node_modules/ws/lib/stream.js"(exports, module) {
    "use strict";
    var WebSocket2 = require_websocket();
    var { Duplex } = __require("stream");
    function emitClose(stream) {
      stream.emit("close");
    }
    function duplexOnEnd() {
      if (!this.destroyed && this._writableState.finished) {
        this.destroy();
      }
    }
    function duplexOnError(err) {
      this.removeListener("error", duplexOnError);
      this.destroy();
      if (this.listenerCount("error") === 0) {
        this.emit("error", err);
      }
    }
    function createWebSocketStream2(ws, options) {
      let terminateOnDestroy = true;
      const duplex = new Duplex({
        ...options,
        autoDestroy: false,
        emitClose: false,
        objectMode: false,
        writableObjectMode: false
      });
      ws.on("message", function message(msg, isBinary) {
        const data = !isBinary && duplex._readableState.objectMode ? msg.toString() : msg;
        if (!duplex.push(data)) ws.pause();
      });
      ws.once("error", function error(err) {
        if (duplex.destroyed) return;
        terminateOnDestroy = false;
        duplex.destroy(err);
      });
      ws.once("close", function close() {
        if (duplex.destroyed) return;
        duplex.push(null);
      });
      duplex._destroy = function(err, callback) {
        if (ws.readyState === ws.CLOSED) {
          callback(err);
          process.nextTick(emitClose, duplex);
          return;
        }
        let called = false;
        ws.once("error", function error(err2) {
          called = true;
          callback(err2);
        });
        ws.once("close", function close() {
          if (!called) callback(err);
          process.nextTick(emitClose, duplex);
        });
        if (terminateOnDestroy) ws.terminate();
      };
      duplex._final = function(callback) {
        if (ws.readyState === ws.CONNECTING) {
          ws.once("open", function open() {
            duplex._final(callback);
          });
          return;
        }
        if (ws._socket === null) return;
        if (ws._socket._writableState.finished) {
          callback();
          if (duplex._readableState.endEmitted) duplex.destroy();
        } else {
          ws._socket.once("finish", function finish() {
            callback();
          });
          ws.close();
        }
      };
      duplex._read = function() {
        if (ws.isPaused) ws.resume();
      };
      duplex._write = function(chunk, encoding, callback) {
        if (ws.readyState === ws.CONNECTING) {
          ws.once("open", function open() {
            duplex._write(chunk, encoding, callback);
          });
          return;
        }
        ws.send(chunk, callback);
      };
      duplex.on("end", duplexOnEnd);
      duplex.on("error", duplexOnError);
      return duplex;
    }
    module.exports = createWebSocketStream2;
  }
});

// node_modules/ws/lib/subprotocol.js
var require_subprotocol = __commonJS({
  "node_modules/ws/lib/subprotocol.js"(exports, module) {
    "use strict";
    var { tokenChars } = require_validation();
    function parse(header) {
      const protocols = /* @__PURE__ */ new Set();
      let start = -1;
      let end = -1;
      let i = 0;
      for (i; i < header.length; i++) {
        const code = header.charCodeAt(i);
        if (end === -1 && tokenChars[code] === 1) {
          if (start === -1) start = i;
        } else if (i !== 0 && (code === 32 || code === 9)) {
          if (end === -1 && start !== -1) end = i;
        } else if (code === 44) {
          if (start === -1) {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
          if (end === -1) end = i;
          const protocol2 = header.slice(start, end);
          if (protocols.has(protocol2)) {
            throw new SyntaxError(`The "${protocol2}" subprotocol is duplicated`);
          }
          protocols.add(protocol2);
          start = end = -1;
        } else {
          throw new SyntaxError(`Unexpected character at index ${i}`);
        }
      }
      if (start === -1 || end !== -1) {
        throw new SyntaxError("Unexpected end of input");
      }
      const protocol = header.slice(start, i);
      if (protocols.has(protocol)) {
        throw new SyntaxError(`The "${protocol}" subprotocol is duplicated`);
      }
      protocols.add(protocol);
      return protocols;
    }
    module.exports = { parse };
  }
});

// node_modules/ws/lib/websocket-server.js
var require_websocket_server = __commonJS({
  "node_modules/ws/lib/websocket-server.js"(exports, module) {
    "use strict";
    var EventEmitter = __require("events");
    var http3 = __require("http");
    var { Duplex } = __require("stream");
    var { createHash } = __require("crypto");
    var extension = require_extension();
    var PerMessageDeflate = require_permessage_deflate();
    var subprotocol = require_subprotocol();
    var WebSocket2 = require_websocket();
    var { GUID, kWebSocket } = require_constants();
    var keyRegex = /^[+/0-9A-Za-z]{22}==$/;
    var RUNNING = 0;
    var CLOSING = 1;
    var CLOSED = 2;
    var WebSocketServer2 = class extends EventEmitter {
      /**
       * Create a `WebSocketServer` instance.
       *
       * @param {Object} options Configuration options
       * @param {Boolean} [options.allowSynchronousEvents=true] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {Boolean} [options.autoPong=true] Specifies whether or not to
       *     automatically send a pong in response to a ping
       * @param {Number} [options.backlog=511] The maximum length of the queue of
       *     pending connections
       * @param {Boolean} [options.clientTracking=true] Specifies whether or not to
       *     track clients
       * @param {Function} [options.handleProtocols] A hook to handle protocols
       * @param {String} [options.host] The hostname where to bind the server
       * @param {Number} [options.maxPayload=104857600] The maximum allowed message
       *     size
       * @param {Boolean} [options.noServer=false] Enable no server mode
       * @param {String} [options.path] Accept only connections matching this path
       * @param {(Boolean|Object)} [options.perMessageDeflate=false] Enable/disable
       *     permessage-deflate
       * @param {Number} [options.port] The port where to bind the server
       * @param {(http.Server|https.Server)} [options.server] A pre-created HTTP/S
       *     server to use
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       * @param {Function} [options.verifyClient] A hook to reject connections
       * @param {Function} [options.WebSocket=WebSocket] Specifies the `WebSocket`
       *     class to use. It must be the `WebSocket` class or class that extends it
       * @param {Function} [callback] A listener for the `listening` event
       */
      constructor(options, callback) {
        super();
        options = {
          allowSynchronousEvents: true,
          autoPong: true,
          maxPayload: 100 * 1024 * 1024,
          skipUTF8Validation: false,
          perMessageDeflate: false,
          handleProtocols: null,
          clientTracking: true,
          verifyClient: null,
          noServer: false,
          backlog: null,
          // use default (511 as implemented in net.js)
          server: null,
          host: null,
          path: null,
          port: null,
          WebSocket: WebSocket2,
          ...options
        };
        if (options.port == null && !options.server && !options.noServer || options.port != null && (options.server || options.noServer) || options.server && options.noServer) {
          throw new TypeError(
            'One and only one of the "port", "server", or "noServer" options must be specified'
          );
        }
        if (options.port != null) {
          this._server = http3.createServer((req, res) => {
            const body = http3.STATUS_CODES[426];
            res.writeHead(426, {
              "Content-Length": body.length,
              "Content-Type": "text/plain"
            });
            res.end(body);
          });
          this._server.listen(
            options.port,
            options.host,
            options.backlog,
            callback
          );
        } else if (options.server) {
          this._server = options.server;
        }
        if (this._server) {
          const emitConnection = this.emit.bind(this, "connection");
          this._removeListeners = addListeners(this._server, {
            listening: this.emit.bind(this, "listening"),
            error: this.emit.bind(this, "error"),
            upgrade: (req, socket, head) => {
              this.handleUpgrade(req, socket, head, emitConnection);
            }
          });
        }
        if (options.perMessageDeflate === true) options.perMessageDeflate = {};
        if (options.clientTracking) {
          this.clients = /* @__PURE__ */ new Set();
          this._shouldEmitClose = false;
        }
        this.options = options;
        this._state = RUNNING;
      }
      /**
       * Returns the bound address, the address family name, and port of the server
       * as reported by the operating system if listening on an IP socket.
       * If the server is listening on a pipe or UNIX domain socket, the name is
       * returned as a string.
       *
       * @return {(Object|String|null)} The address of the server
       * @public
       */
      address() {
        if (this.options.noServer) {
          throw new Error('The server is operating in "noServer" mode');
        }
        if (!this._server) return null;
        return this._server.address();
      }
      /**
       * Stop the server from accepting new connections and emit the `'close'` event
       * when all existing connections are closed.
       *
       * @param {Function} [cb] A one-time listener for the `'close'` event
       * @public
       */
      close(cb) {
        if (this._state === CLOSED) {
          if (cb) {
            this.once("close", () => {
              cb(new Error("The server is not running"));
            });
          }
          process.nextTick(emitClose, this);
          return;
        }
        if (cb) this.once("close", cb);
        if (this._state === CLOSING) return;
        this._state = CLOSING;
        if (this.options.noServer || this.options.server) {
          if (this._server) {
            this._removeListeners();
            this._removeListeners = this._server = null;
          }
          if (this.clients) {
            if (!this.clients.size) {
              process.nextTick(emitClose, this);
            } else {
              this._shouldEmitClose = true;
            }
          } else {
            process.nextTick(emitClose, this);
          }
        } else {
          const server = this._server;
          this._removeListeners();
          this._removeListeners = this._server = null;
          server.close(() => {
            emitClose(this);
          });
        }
      }
      /**
       * See if a given request should be handled by this server instance.
       *
       * @param {http.IncomingMessage} req Request object to inspect
       * @return {Boolean} `true` if the request is valid, else `false`
       * @public
       */
      shouldHandle(req) {
        if (this.options.path) {
          const index = req.url.indexOf("?");
          const pathname = index !== -1 ? req.url.slice(0, index) : req.url;
          if (pathname !== this.options.path) return false;
        }
        return true;
      }
      /**
       * Handle a HTTP Upgrade request.
       *
       * @param {http.IncomingMessage} req The request object
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Function} cb Callback
       * @public
       */
      handleUpgrade(req, socket, head, cb) {
        socket.on("error", socketOnError);
        const key = req.headers["sec-websocket-key"];
        const upgrade = req.headers.upgrade;
        const version = +req.headers["sec-websocket-version"];
        if (req.method !== "GET") {
          const message = "Invalid HTTP method";
          abortHandshakeOrEmitwsClientError(this, req, socket, 405, message);
          return;
        }
        if (upgrade === void 0 || upgrade.toLowerCase() !== "websocket") {
          const message = "Invalid Upgrade header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
          return;
        }
        if (key === void 0 || !keyRegex.test(key)) {
          const message = "Missing or invalid Sec-WebSocket-Key header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
          return;
        }
        if (version !== 13 && version !== 8) {
          const message = "Missing or invalid Sec-WebSocket-Version header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message, {
            "Sec-WebSocket-Version": "13, 8"
          });
          return;
        }
        if (!this.shouldHandle(req)) {
          abortHandshake(socket, 400);
          return;
        }
        const secWebSocketProtocol = req.headers["sec-websocket-protocol"];
        let protocols = /* @__PURE__ */ new Set();
        if (secWebSocketProtocol !== void 0) {
          try {
            protocols = subprotocol.parse(secWebSocketProtocol);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Protocol header";
            abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
            return;
          }
        }
        const secWebSocketExtensions = req.headers["sec-websocket-extensions"];
        const extensions = {};
        if (this.options.perMessageDeflate && secWebSocketExtensions !== void 0) {
          const perMessageDeflate = new PerMessageDeflate(
            this.options.perMessageDeflate,
            true,
            this.options.maxPayload
          );
          try {
            const offers = extension.parse(secWebSocketExtensions);
            if (offers[PerMessageDeflate.extensionName]) {
              perMessageDeflate.accept(offers[PerMessageDeflate.extensionName]);
              extensions[PerMessageDeflate.extensionName] = perMessageDeflate;
            }
          } catch (err) {
            const message = "Invalid or unacceptable Sec-WebSocket-Extensions header";
            abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
            return;
          }
        }
        if (this.options.verifyClient) {
          const info = {
            origin: req.headers[`${version === 8 ? "sec-websocket-origin" : "origin"}`],
            secure: !!(req.socket.authorized || req.socket.encrypted),
            req
          };
          if (this.options.verifyClient.length === 2) {
            this.options.verifyClient(info, (verified, code, message, headers) => {
              if (!verified) {
                return abortHandshake(socket, code || 401, message, headers);
              }
              this.completeUpgrade(
                extensions,
                key,
                protocols,
                req,
                socket,
                head,
                cb
              );
            });
            return;
          }
          if (!this.options.verifyClient(info)) return abortHandshake(socket, 401);
        }
        this.completeUpgrade(extensions, key, protocols, req, socket, head, cb);
      }
      /**
       * Upgrade the connection to WebSocket.
       *
       * @param {Object} extensions The accepted extensions
       * @param {String} key The value of the `Sec-WebSocket-Key` header
       * @param {Set} protocols The subprotocols
       * @param {http.IncomingMessage} req The request object
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Function} cb Callback
       * @throws {Error} If called more than once with the same socket
       * @private
       */
      completeUpgrade(extensions, key, protocols, req, socket, head, cb) {
        if (!socket.readable || !socket.writable) return socket.destroy();
        if (socket[kWebSocket]) {
          throw new Error(
            "server.handleUpgrade() was called more than once with the same socket, possibly due to a misconfiguration"
          );
        }
        if (this._state > RUNNING) return abortHandshake(socket, 503);
        const digest = createHash("sha1").update(key + GUID).digest("base64");
        const headers = [
          "HTTP/1.1 101 Switching Protocols",
          "Upgrade: websocket",
          "Connection: Upgrade",
          `Sec-WebSocket-Accept: ${digest}`
        ];
        const ws = new this.options.WebSocket(null, void 0, this.options);
        if (protocols.size) {
          const protocol = this.options.handleProtocols ? this.options.handleProtocols(protocols, req) : protocols.values().next().value;
          if (protocol) {
            headers.push(`Sec-WebSocket-Protocol: ${protocol}`);
            ws._protocol = protocol;
          }
        }
        if (extensions[PerMessageDeflate.extensionName]) {
          const params = extensions[PerMessageDeflate.extensionName].params;
          const value = extension.format({
            [PerMessageDeflate.extensionName]: [params]
          });
          headers.push(`Sec-WebSocket-Extensions: ${value}`);
          ws._extensions = extensions;
        }
        this.emit("headers", headers, req);
        socket.write(headers.concat("\r\n").join("\r\n"));
        socket.removeListener("error", socketOnError);
        ws.setSocket(socket, head, {
          allowSynchronousEvents: this.options.allowSynchronousEvents,
          maxPayload: this.options.maxPayload,
          skipUTF8Validation: this.options.skipUTF8Validation
        });
        if (this.clients) {
          this.clients.add(ws);
          ws.on("close", () => {
            this.clients.delete(ws);
            if (this._shouldEmitClose && !this.clients.size) {
              process.nextTick(emitClose, this);
            }
          });
        }
        cb(ws, req);
      }
    };
    module.exports = WebSocketServer2;
    function addListeners(server, map) {
      for (const event of Object.keys(map)) server.on(event, map[event]);
      return function removeListeners() {
        for (const event of Object.keys(map)) {
          server.removeListener(event, map[event]);
        }
      };
    }
    function emitClose(server) {
      server._state = CLOSED;
      server.emit("close");
    }
    function socketOnError() {
      this.destroy();
    }
    function abortHandshake(socket, code, message, headers) {
      message = message || http3.STATUS_CODES[code];
      headers = {
        Connection: "close",
        "Content-Type": "text/html",
        "Content-Length": Buffer.byteLength(message),
        ...headers
      };
      socket.once("finish", socket.destroy);
      socket.end(
        `HTTP/1.1 ${code} ${http3.STATUS_CODES[code]}\r
` + Object.keys(headers).map((h) => `${h}: ${headers[h]}`).join("\r\n") + "\r\n\r\n" + message
      );
    }
    function abortHandshakeOrEmitwsClientError(server, req, socket, code, message, headers) {
      if (server.listenerCount("wsClientError")) {
        const err = new Error(message);
        Error.captureStackTrace(err, abortHandshakeOrEmitwsClientError);
        server.emit("wsClientError", err, socket, req);
      } else {
        abortHandshake(socket, code, message, headers);
      }
    }
  }
});

// src/main.js
import fs6 from "node:fs";
import path4 from "node:path";
import { fileURLToPath as fileURLToPath2 } from "node:url";

// node_modules/@openchamber/sdk/dist/scrollbar-style.js
var GUEST_SCROLLING_ATTRIBUTE = "data-oc-scrolling";
var GUEST_SCROLLBAR_CSS = `
:root {
  /* Quiet at rest like the app's own thumbs; hover gives a clear grab target. */
  --oc-scrollbar-thumb: color-mix(in srgb, var(--oc-muted, currentColor) 18%, transparent);
  --oc-scrollbar-thumb-hover: color-mix(in srgb, var(--oc-muted, currentColor) 36%, transparent);
  scrollbar-gutter: stable;
}
* {
  scrollbar-width: thin;
  scrollbar-color: transparent transparent;
}
:hover, [${GUEST_SCROLLING_ATTRIBUTE}] {
  scrollbar-color: var(--oc-scrollbar-thumb) transparent;
}
/* Chromium's standard scrollbar properties otherwise override its pseudo-elements. */
@supports selector(::-webkit-scrollbar) {
  *, :hover, [${GUEST_SCROLLING_ATTRIBUTE}] { scrollbar-width: auto; scrollbar-color: auto; }
  ::-webkit-scrollbar { width: 6px; height: 6px; background: transparent; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb {
    background: transparent;
    border-radius: 999px;
    min-width: 24px;
    min-height: 24px;
  }
  :hover::-webkit-scrollbar-thumb, [${GUEST_SCROLLING_ATTRIBUTE}]::-webkit-scrollbar-thumb { background: var(--oc-scrollbar-thumb); }
  ::-webkit-scrollbar-thumb:hover { background: var(--oc-scrollbar-thumb-hover); }
  ::-webkit-scrollbar-corner { background: transparent; }
  ::-webkit-scrollbar-button { display: none; width: 0; height: 0; }
}
@media (forced-colors: active) {
  *, :hover, [${GUEST_SCROLLING_ATTRIBUTE}] { scrollbar-color: auto; }
  ::-webkit-scrollbar-thumb, ::-webkit-scrollbar-thumb:hover { background: CanvasText; }
}
`;
function installGuestScrollbarActivity(doc) {
  const root = doc.documentElement;
  if (root.hasAttribute("data-oc-scrollbar-activity"))
    return;
  root.setAttribute("data-oc-scrollbar-activity", "");
  const timers = /* @__PURE__ */ new WeakMap();
  doc.addEventListener("scroll", (event) => {
    const target = event.target === doc ? root : event.target;
    if (!(target instanceof Element))
      return;
    if (!target.hasAttribute("data-oc-scrolling"))
      target.setAttribute("data-oc-scrolling", "");
    const pending = timers.get(target);
    if (pending !== void 0)
      clearTimeout(pending);
    timers.set(target, setTimeout(() => {
      timers.delete(target);
      target.removeAttribute("data-oc-scrolling");
    }, 1e3));
  }, { capture: true, passive: true });
}
var GUEST_SCROLLBAR_SCRIPT = `(${installGuestScrollbarActivity.toString()})(document);`;

// node_modules/@openchamber/sdk/dist/manifest.js
var GUEST_PROVIDER_LOGO_BYTES_MAX = 1024 * 1024;
var TRACKER_URL_TOKENS = ["{id}", "{segment}", "{segments+}"];
var TRACKER_URL_TOKEN_SET = new Set(TRACKER_URL_TOKENS);

// node_modules/@openchamber/sdk/dist/session-events.js
var GUEST_SESSION_EVENT_TYPES = [
  "turn-finished",
  "turn-failed",
  "permission-asked",
  "question-asked",
  "turn-started",
  "session-created",
  "session-archived",
  "session-deleted"
];
var SESSION_EVENTS_PATH = "/session-events";
var SESSION_EVENTS_WIRE_VERSION = 1;
var SESSION_EVENTS_IDLE_MS = 10 * 6e4;
var EVENT_TYPES = new Set(GUEST_SESSION_EVENT_TYPES);
var isGuestSessionEventType = (value) => EVENT_TYPES.has(value);
var readSessionEventRequest = (body) => {
  let wire;
  try {
    const parsed = JSON.parse(body);
    if (Object(parsed) !== parsed || parsed === null)
      return null;
    wire = parsed;
  } catch {
    return null;
  }
  const { v, requestId, event, content } = wire;
  if (v !== SESSION_EVENTS_WIRE_VERSION)
    return null;
  if (String(requestId) !== requestId || requestId.length === 0)
    return null;
  if (Object(event) !== event || event === void 0)
    return null;
  const { id, type, at, session, project, linked, permission, question } = event;
  if (String(id) !== id || id.length === 0)
    return null;
  if (String(type) !== type || !isGuestSessionEventType(type))
    return null;
  if (!Number.isFinite(at))
    return null;
  if (Object(session) !== session || session === void 0)
    return null;
  const sessionId = session.id;
  if (String(sessionId) !== sessionId || sessionId.length === 0)
    return null;
  const parentId = session.parentId;
  if (parentId !== null && (String(parentId) !== parentId || parentId.length === 0))
    return null;
  if (Object(project) !== project || project === void 0)
    return null;
  const directory = project.directory;
  if (directory !== null && (String(directory) !== directory || directory.length === 0))
    return null;
  if (!Array.isArray(linked))
    return null;
  const request = {
    v: SESSION_EVENTS_WIRE_VERSION,
    requestId,
    event: { id, type, at: Number(at), session: { id: sessionId, parentId }, project: { directory }, linked }
  };
  if (permission !== void 0) {
    if (Object(permission) !== permission)
      return null;
    const permissionRequestId = permission.requestId;
    if (String(permissionRequestId) !== permissionRequestId || permissionRequestId.length === 0)
      return null;
    request.event.permission = { requestId: permissionRequestId };
  }
  if (question !== void 0) {
    if (Object(question) !== question)
      return null;
    const { kind, id: questionId } = question;
    if (kind !== "form" && kind !== "page")
      return null;
    if (String(questionId) !== questionId || questionId.length === 0)
      return null;
    request.event.question = { kind, id: questionId };
  }
  if (content !== void 0) {
    if (Object(content) !== content || content.type !== type)
      return null;
    request.content = content;
  }
  return request;
};

// node_modules/@openchamber/sdk/dist/service-host.js
var SERVICE_HOST_PATH = "/service/call";
var OPENCHAMBER_HOST_CALLBACK_URL_ENV = "OPENCHAMBER_HOST_CALLBACK_URL";
var SERVICE_HOST_TIMEOUT_MS = 3e4;
var SERVICE_SCHEDULE_IDLE_MS = 10 * 6e4;
var MENTIONS_IDLE_MS = 10 * 6e4;
var ServiceHostError = class extends Error {
  code;
  status;
  constructor(message, code, status) {
    super(message);
    this.name = "ServiceHostError";
    this.code = code;
    this.status = status;
  }
};
var createServiceHost = ({ env }) => {
  const call2 = async (method, input) => {
    const base = env[OPENCHAMBER_HOST_CALLBACK_URL_ENV];
    const token = env.OPENCHAMBER_SERVICE_TOKEN;
    if (!base || !token)
      throw new ServiceHostError("This service was not started by OpenChamber.", "HOST_UNAVAILABLE", 0);
    let response;
    try {
      response = await fetch(`${base.replace(/\/+$/, "")}${SERVICE_HOST_PATH}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ method, input }),
        signal: AbortSignal.timeout(SERVICE_HOST_TIMEOUT_MS)
      });
    } catch {
      throw new ServiceHostError("OpenChamber did not answer.", "HOST_UNAVAILABLE", 0);
    }
    const body = await response.json().catch(() => null);
    if (response.ok && body?.result !== void 0)
      return body.result;
    throw new ServiceHostError(body?.error?.message ?? `OpenChamber answered HTTP ${response.status}.`, body?.error?.code ?? "HOST_UNAVAILABLE", response.status);
  };
  return {
    sessions: {
      start: (input) => call2("sessions.start", input),
      send: (sessionId, prompt) => call2("sessions.send", { sessionId, prompt }),
      retry: (sessionId) => call2("sessions.retry", { sessionId }),
      status: (sessionId) => call2("sessions.status", { sessionId }),
      lastReply: (sessionId) => call2("sessions.lastReply", { sessionId }),
      stop: (sessionId) => call2("sessions.stop", { sessionId }),
      answerPermission: (sessionId, requestId, answer) => call2("sessions.answerPermission", { sessionId, requestId, ...answer }),
      answerForm: (sessionId, formId, values, message) => call2("sessions.answerForm", { sessionId, formId, values, ...message === void 0 ? {} : { message } })
    },
    setInstructions: (directory, text2) => call2("instructions.set", { directory, text: text2 }),
    emit: (topic, data) => call2("panels.emit", { topic, data }),
    readSettings: () => call2("settings.read", {}).then(({ settings }) => settings),
    needsConfiguration: (message) => call2("status.set", { needsConfiguration: message }),
    setMark: (target, mark) => call2("marks.set", { target, mark })
  };
};

// node_modules/@openchamber/sdk/dist/waits.js
var WAITS_START_PATH = "/waits/start";
var WAITS_CHECK_PATH = "/waits/check";
var WAITS_WIRE_VERSION = 1;
var parseBody = (body) => {
  try {
    const parsed = JSON.parse(body);
    return Object(parsed) === parsed && parsed !== null && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
};
var argsOf = (wire) => {
  if (Object(wire) !== wire || wire === void 0 || Array.isArray(wire))
    return null;
  const args = {};
  for (const [name, entry] of Object.entries(wire)) {
    if (String(entry) !== entry && !Number.isFinite(entry) && entry !== true && entry !== false)
      return null;
    args[name] = entry;
  }
  return args;
};
var readWaitStartRequest = (body) => {
  const wire = parseBody(body);
  if (!wire || wire.v !== WAITS_WIRE_VERSION)
    return null;
  const { requestId, wait: wait2 } = wire;
  if (String(requestId) !== requestId || requestId.length === 0)
    return null;
  if (Object(wait2) !== wait2 || wait2 === void 0)
    return null;
  const { id, type, session } = wait2;
  if (String(id) !== id || id.length === 0 || String(type) !== type || type.length === 0)
    return null;
  const args = argsOf(wait2.args);
  if (!args)
    return null;
  if (Object(session) !== session || session === void 0)
    return null;
  const sessionId = session.id;
  if (String(sessionId) !== sessionId || sessionId.length === 0)
    return null;
  const directory = session.directory;
  if (directory !== null && (String(directory) !== directory || directory.length === 0))
    return null;
  return { v: WAITS_WIRE_VERSION, requestId, wait: { id, type, args, session: { id: sessionId, directory } } };
};
var readWaitCheckRequest = (body) => {
  const wire = parseBody(body);
  if (!wire || wire.v !== WAITS_WIRE_VERSION)
    return null;
  const { requestId } = wire;
  if (String(requestId) !== requestId || requestId.length === 0 || !Array.isArray(wire.waits))
    return null;
  const waits = [];
  for (const entry of wire.waits) {
    if (Object(entry) !== entry || entry.state === void 0)
      return null;
    const { id, type, state } = entry;
    if (String(id) !== id || id.length === 0 || String(type) !== type || type.length === 0)
      return null;
    const args = argsOf(entry.args);
    if (!args)
      return null;
    waits.push({ id, type, args, state });
  }
  return { v: WAITS_WIRE_VERSION, requestId, waits };
};

// node_modules/@openchamber/sdk/dist/contract.js
var GUEST_FILE_STAT_KINDS = ["file", "directory", "other", "missing"];
var GUEST_CLIPBOARD_TEXT_MAX = 32e3;
var GUEST_GENERATE_LATE_KEEP_MS = 60 * 6e4;
var HOST_REQUEST_ERROR_CODES = [
  "HOST_UNAVAILABLE",
  "HOST_TIMEOUT",
  "HOST_REJECTED",
  "DISCONNECTED",
  "DISABLED",
  "BAD_PATH",
  "NO_INTEGRATION",
  "NO_SERVICE",
  "SERVICE_FAILED",
  "REQUEST_FAILED",
  "RESPONSE_TOO_LARGE",
  "NO_SESSION",
  "SESSION_BUSY",
  "NOT_GRANTED",
  "NO_DIRECTORY",
  "NOT_FOUND",
  "FILE_TOO_LARGE",
  "DENIED",
  "NO_MODEL",
  "MODEL_FAILED",
  "UNSUPPORTED"
];
var SERVICE_STATUS_VALUES = ["stopped", "starting", "ready", "failed"];
var hostRequestErrorCodeSet = new Set(HOST_REQUEST_ERROR_CODES);
var serviceStatusSet = new Set(SERVICE_STATUS_VALUES);
var fileStatKindSet = new Set(GUEST_FILE_STAT_KINDS);

// node_modules/@openchamber/sdk/dist/service-providers.js
var BROWSER_PROVIDER_PATH = "/browser-control";
var BROWSER_CONTROL_ACTIONS = [
  "browser.open",
  "browser.snapshot",
  "browser.click",
  "browser.type",
  "browser.select",
  "browser.scroll",
  "browser.back",
  "browser.forward",
  "browser.inspect",
  "browser.capture",
  "browser.resize",
  "browser.close"
];
var BROWSER_PROVIDER_OPEN_TIMEOUT_MS = 45e3;
var BROWSER_PROVIDER_ACTION_TIMEOUT_MS = 2e4;
var BROWSER_PROVIDER_IDLE_MS = 10 * 6e4;
var CONTROL_ACTIONS = new Set(BROWSER_CONTROL_ACTIONS);
var isBrowserControlAction = (value) => CONTROL_ACTIONS.has(value);
var readContext = (wire) => {
  const directory = wire?.directory;
  const sessionId = wire?.sessionId;
  return {
    directory: String(directory) === directory && directory.length > 0 ? directory : null,
    sessionId: String(sessionId) === sessionId && sessionId.length > 0 ? sessionId : null
  };
};
var readBrowserProviderRequest = (body) => {
  let wire;
  try {
    const parsed = JSON.parse(body);
    if (Object(parsed) !== parsed || parsed === null)
      return null;
    wire = parsed;
  } catch {
    return null;
  }
  const { requestId, action, parameters, context } = wire;
  if (String(requestId) !== requestId || requestId.length === 0)
    return null;
  if (String(action) !== action || !isBrowserControlAction(action))
    return null;
  if (Object(parameters) !== parameters)
    return null;
  return { requestId, action, parameters, context: readContext(context) };
};
var SOURCE_CONTROL_PROVIDER_IDLE_MS = 10 * 6e4;
var NOTIFICATIONS_PROVIDER_IDLE_MS = 10 * 6e4;
var TRACKER_PROVIDER_IDLE_MS = 10 * 6e4;
var QUOTA_PROVIDER_IDLE_MS = 10 * 6e4;

// node_modules/@openchamber/sdk/dist/service-surface.js
var SURFACE_FRAME_PATH = "/surface/frame";
var SURFACE_INPUT_PATH = "/surface/input";
var SURFACE_CONTROL_PATH = "/surface/control";
var SURFACE_RESIZE_PATH = "/surface/resize";
var SURFACE_CLIPBOARD_PATH = "/surface/clipboard";
var SURFACE_SEQ_HEADER = "x-surface-seq";
var SURFACE_WIDTH_HEADER = "x-surface-width";
var SURFACE_HEIGHT_HEADER = "x-surface-height";
var SURFACE_TITLE_HEADER = "x-surface-title";
var SURFACE_AGENT_ACTIVE_HEADER = "x-surface-agent-active";
var SURFACE_VIEWER_HEADER = "x-surface-viewer";
var SURFACE_FRAME_SEQ_HEADER = "x-surface-frame-seq";
var SURFACE_VIEWER_CONTROLS_HEADER = "x-surface-viewer-controls";
var SURFACE_FRAME_WAIT_MS = 25e3;
var SURFACE_FRAME_MAX_BYTES = 8e6;
var SURFACE_INPUT_BATCH_MAX = 256;
var SURFACE_TEXT_MAX = 64e3;
var SURFACE_TITLE_MAX = 200;
var SURFACE_DIMENSION_MAX = 16384;
var SURFACE_CONTROLLERS = ["none", "agent", "user"];
var isFiniteNumber = (value) => Number(value) === value && Number.isFinite(value);
var isBool = (value) => value === true || value === false;
var isText = (value) => String(value) === value;
var readModifiers = (value) => {
  if (Object(value) !== value || value === null)
    return null;
  const wire = value;
  if (!isBool(wire.alt) || !isBool(wire.ctrl) || !isBool(wire.meta) || !isBool(wire.shift))
    return null;
  return { alt: wire.alt, ctrl: wire.ctrl, meta: wire.meta, shift: wire.shift };
};
var readEvent = (value) => {
  if (value.type === "text") {
    if (!isText(value.text) || value.text.length > SURFACE_TEXT_MAX)
      return null;
    return { type: "text", text: value.text };
  }
  const modifiers = readModifiers(value.modifiers);
  if (!modifiers)
    return null;
  if (value.type === "pointer") {
    if (value.action !== "down" && value.action !== "up" && value.action !== "move")
      return null;
    if (!isFiniteNumber(value.x) || !isFiniteNumber(value.y) || !isFiniteNumber(value.button) || !isFiniteNumber(value.buttons))
      return null;
    return { type: "pointer", action: value.action, x: value.x, y: value.y, button: value.button, buttons: value.buttons, modifiers };
  }
  if (value.type === "wheel") {
    if (!isFiniteNumber(value.x) || !isFiniteNumber(value.y) || !isFiniteNumber(value.deltaX) || !isFiniteNumber(value.deltaY))
      return null;
    return { type: "wheel", x: value.x, y: value.y, deltaX: value.deltaX, deltaY: value.deltaY, modifiers };
  }
  if (value.type === "key") {
    if (value.action !== "down" && value.action !== "up")
      return null;
    if (!isText(value.key) || !isText(value.code) || value.key.length > 64 || value.code.length > 64)
      return null;
    if (value.keyCode === void 0)
      return { type: "key", action: value.action, key: value.key, code: value.code, modifiers };
    if (!isFiniteNumber(value.keyCode) || !Number.isInteger(value.keyCode) || value.keyCode < 0 || value.keyCode > 255)
      return null;
    return { type: "key", action: value.action, key: value.key, code: value.code, keyCode: value.keyCode, modifiers };
  }
  return null;
};
var readSurfaceInputBatch = (body) => {
  let parsed;
  try {
    parsed = JSON.parse(body);
  } catch {
    return null;
  }
  if (Object(parsed) !== parsed || parsed === null || !Array.isArray(parsed.events))
    return null;
  if (parsed.events.length > SURFACE_INPUT_BATCH_MAX)
    return null;
  const events = [];
  for (const item of parsed.events) {
    if (Object(item) !== item || item === null)
      return null;
    const event = readEvent(item);
    if (!event)
      return null;
    events.push(event);
  }
  return { events };
};
var CONTROLLERS = new Set(SURFACE_CONTROLLERS);
var readSurfaceControlNotice = (body) => {
  let parsed;
  try {
    parsed = JSON.parse(body);
  } catch {
    return null;
  }
  if (Object(parsed) !== parsed || parsed === null)
    return null;
  const { controller, viewer } = parsed;
  if (!isText(controller) || !CONTROLLERS.has(controller))
    return null;
  const notice = { controller };
  if (controller === "user" && isText(viewer) && viewer.length > 0)
    notice.viewer = viewer;
  return notice;
};
var readSurfaceResizeRequest = (body) => {
  let parsed;
  try {
    parsed = JSON.parse(body);
  } catch {
    return null;
  }
  if (Object(parsed) !== parsed || parsed === null)
    return null;
  const { width, height } = parsed;
  if (!isFiniteNumber(width) || !isFiniteNumber(height))
    return null;
  if (width < 1 || height < 1 || width > SURFACE_DIMENSION_MAX || height > SURFACE_DIMENSION_MAX)
    return null;
  return { width: Math.round(width), height: Math.round(height) };
};

// src/basic-auth.js
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
var BASIC_AUTH_PATH_PREFIX = "/basic-auth/";
var BASIC_AUTH_USERNAME_ENV = "SERVER_BROWSER_USERNAME";
var BASIC_AUTH_PASSWORD_ENV = "SERVER_BROWSER_PASSWORD";
var CHALLENGE_TTL_MS = 15 * 6e4;
var MAX_CHALLENGES = 32;
var FIELD_MAX = 1024;
var HTTP_PROTOCOLS = /* @__PURE__ */ new Set(["http:", "https:"]);
var parseBasicAuthEntry = (value, index) => {
  const label = `config.basicAuth[${index}]`;
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`${label} must be an object with origin, username and passwordFile`);
  }
  let url;
  try {
    url = new URL(value.origin);
  } catch {
    throw new Error(`${label}.origin is not a valid URL origin`);
  }
  if (!HTTP_PROTOCOLS.has(url.protocol) || url.username || url.password || url.pathname !== "/" || url.search || url.hash) {
    throw new Error(`${label}.origin must be an http(s) origin without credentials, path, query, or hash`);
  }
  if (typeof value.username !== "string" || value.username.length === 0 || value.username.length > FIELD_MAX) {
    throw new Error(`${label}.username must be a non-empty string`);
  }
  if (typeof value.passwordFile !== "string" || !path.isAbsolute(value.passwordFile)) {
    throw new Error(`${label}.passwordFile must be an absolute path`);
  }
  return Object.freeze({ origin: url.origin, username: value.username, passwordFile: value.passwordFile });
};
var originOf = (value) => {
  try {
    const url = new URL(value);
    return HTTP_PROTOCOLS.has(url.protocol) ? url.origin : null;
  } catch {
    return null;
  }
};
var readPasswordFile = (file) => {
  try {
    return fs.readFileSync(file, "utf8").replace(/\r?\n$/, "");
  } catch {
    return null;
  }
};
var createBasicAuthStore = ({ entries = [], handover = false, now = () => Date.now() } = {}) => {
  const challenges = /* @__PURE__ */ new Map();
  let intakeBase = null;
  const prune = () => {
    const time = now();
    for (const [id, challenge] of challenges) if (challenge.expires <= time) challenges.delete(id);
  };
  const intakeUrl = (id) => `${intakeBase}${BASIC_AUTH_PATH_PREFIX}${id}`;
  const scope = () => {
    const given = /* @__PURE__ */ new Map();
    let closed2 = false;
    const owner = { given, get closed() {
      return closed2;
    } };
    return {
      lookup(origin) {
        const key = originOf(origin);
        if (!key) return null;
        const handed = given.get(key);
        if (handed) return { ...handed, from: "user" };
        const entry = entries.find((candidate) => candidate.origin === key);
        if (!entry) return null;
        const password = readPasswordFile(entry.passwordFile);
        return password === null ? null : { username: entry.username, password, from: "config" };
      },
      // Chrome asked again after the stored credentials, so the server refused them.
      reject(origin) {
        const key = originOf(origin);
        if (key) given.delete(key);
      },
      // A one-time address that takes credentials for this origin, for this
      // scope. Whoever knows it can only hand credentials over, never read any.
      challenge(origin) {
        const key = originOf(origin);
        if (!handover || closed2 || !key || !intakeBase) return null;
        prune();
        for (const [id2, challenge] of challenges) {
          if (challenge.owner === owner && challenge.origin === key) return { id: id2, url: intakeUrl(id2) };
        }
        if (challenges.size >= MAX_CHALLENGES) challenges.delete(challenges.keys().next().value);
        const id = crypto.randomBytes(32).toString("base64url");
        challenges.set(id, { origin: key, owner, expires: now() + CHALLENGE_TTL_MS });
        return { id, url: intakeUrl(id) };
      },
      close() {
        closed2 = true;
        given.clear();
        for (const [id, challenge] of challenges) if (challenge.owner === owner) challenges.delete(id);
      }
    };
  };
  return {
    enabled: handover || entries.length > 0,
    // The service's own loopback address, once it listens.
    setIntakeBase(base) {
      intakeBase = base;
    },
    scope,
    accept(id, body) {
      prune();
      const challenge = challenges.get(id);
      if (!challenge || challenge.owner.closed) return null;
      const { username, password } = body ?? {};
      if (typeof username !== "string" || typeof password !== "string") return null;
      if (username.length === 0 || username.length > FIELD_MAX || password.length > FIELD_MAX) return null;
      challenges.delete(id);
      challenge.owner.given.set(challenge.origin, { username, password });
      return challenge.origin;
    }
  };
};
var authNoticeText = ({ origin, intakeUrl, nodePath, entryPath, rejected }) => {
  const first = rejected ? `${origin} refused the username and password the browser had.` : `${origin} asks for a username and password (HTTP authentication), and the browser has none for it.`;
  if (!intakeUrl) return `${first} Add it to basicAuth in the extension's config.json.`;
  return `${first} Ask the user for them with the openchamber_secret tool, action secret.run: program ${JSON.stringify(nodePath)}, args ${JSON.stringify([entryPath, "basic-auth", intakeUrl])}, inputs with env ${BASIC_AUTH_USERNAME_ENV} and ${BASIC_AUTH_PASSWORD_ENV}. Then open the page again. Never ask for the password in the chat.`;
};
var runBasicAuthCommand = async (args, env = process.env) => {
  const [intakeUrl] = args;
  let url;
  try {
    url = new URL(intakeUrl);
  } catch {
    url = null;
  }
  if (!url || url.protocol !== "http:" || url.hostname !== "127.0.0.1" || !url.pathname.startsWith(BASIC_AUTH_PATH_PREFIX)) {
    console.error("Usage: basic-auth <the http://127.0.0.1 address from the browser notice>");
    return 2;
  }
  const username = env[BASIC_AUTH_USERNAME_ENV];
  const password = env[BASIC_AUTH_PASSWORD_ENV] ?? "";
  if (!username) {
    console.error(`${BASIC_AUTH_USERNAME_ENV} is empty`);
    return 2;
  }
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ username, password })
  }).catch((error) => ({ ok: false, status: 0, error }));
  if (response.ok) {
    console.log("The browser has the credentials. Open the page again.");
    return 0;
  }
  console.error(response.status === 404 ? "That address expired or was used. Open the page again for a new one." : `The browser service did not answer (${response.status || response.error?.message}).`);
  return 1;
};

// src/inspector.js
import crypto2 from "node:crypto";

// src/inspector-format.js
var REDACTED = "[REDACTED]";
var BODY_LIMIT = 8e3;
var sensitiveName = (name) => /auth|cookie|password|passwd|secret|token|credential|apikey|accesskey|privatekey|sessionid|signature|csrf|xsrf|^key$|^code$/i.test(String(name).replace(/[^a-z0-9]/gi, ""));
var boundedString = (value, maxChars, fallback = "") => {
  try {
    return String.prototype.valueOf.call(value).slice(0, maxChars);
  } catch {
    return fallback;
  }
};
var redactUrl = (value, maxChars = 2048) => {
  const source = boundedString(value, Infinity).trim().replace(/[\t\n\r]/g, "");
  if (!source) return "";
  try {
    const absolute = URL.canParse(source);
    const url = new URL(source, "https://inspector.invalid");
    if (!url.host && !["file:", "about:"].includes(url.protocol)) return `${url.protocol}[redacted]`.slice(0, maxChars);
    url.username = "";
    url.password = "";
    for (const key of [...url.searchParams.keys()]) {
      if (sensitiveName(key)) url.searchParams.set(key, REDACTED);
    }
    if (url.hash.includes("=")) {
      const hash = url.hash.slice(1);
      const queryStart = hash.indexOf("?") + 1;
      const params = new URLSearchParams(hash.slice(queryStart));
      for (const key of [...params.keys()]) if (sensitiveName(key)) params.set(key, REDACTED);
      url.hash = hash.slice(0, queryStart) + params.toString();
    }
    const result = absolute ? url.href : /^[/\\]{2}/.test(source) ? url.href.slice(url.protocol.length) : source.split(/[?#]/, 1)[0] + url.search + url.hash;
    return result.slice(0, maxChars);
  } catch {
    return "[Invalid URL]".slice(0, maxChars);
  }
};
var redactTextUrls = (text2) => text2.replace(/\b(?:https?|wss?|file):\/\/[^\s<>"']+/gi, (url) => redactUrl(url));
var formatHeaders = (headers) => {
  const output = [];
  let truncated = false;
  if (headers == null || Object.getPrototypeOf(headers) !== Object.prototype) return { headers: output, truncated };
  for (const [rawName, rawValue] of Object.entries(headers)) {
    if (output.length === 64) {
      truncated = true;
      break;
    }
    const name = boundedString(rawName, 256);
    const rawText = boundedString(rawValue, Infinity);
    const value = sensitiveName(rawName) ? REDACTED : ["location", "referer", "content-location"].includes(rawName.toLowerCase()) ? redactUrl(rawText, Infinity) : redactTextUrls(rawText);
    truncated ||= name.length !== rawName.length || value.length > 1024;
    output.push({ name, value: value.slice(0, 1024) });
  }
  return { headers: output, truncated };
};
var formatRemoteObject = (remoteObject, maxChars = 4e3) => {
  const remote = remoteObject ?? {};
  let text2 = boundedString(remote.description, maxChars + 1, "undefined");
  let truncated = false;
  if (remote.type === "string") text2 = boundedString(remote.value, maxChars + 1, text2);
  else if (remote.type === "undefined") text2 = "undefined";
  else if (remote.type === "boolean") text2 = remote.value === true ? "true" : "false";
  else if (remote.type === "number" || remote.type === "bigint") {
    text2 = boundedString(remote.unserializableValue, maxChars + 1, Number.isFinite(remote.value) ? String(remote.value) : text2);
  } else if (remote.subtype === "null") text2 = "null";
  else if (Array.isArray(remote.preview?.properties)) {
    const properties = remote.preview.properties.slice(0, 10).map((property) => {
      const name = boundedString(property?.name, 128);
      const value = sensitiveName(boundedString(property?.name, Infinity)) ? REDACTED : boundedString(property?.value, maxChars + 1, boundedString(property?.type, 64, "object"));
      return `${name}: ${property?.type === "string" && value !== REDACTED ? JSON.stringify(value) : value}`;
    });
    truncated = remote.preview.overflow === true || remote.preview.properties.length > 10;
    text2 = `${remote.subtype === "array" ? "[" : "{"}${properties.join(", ")}${remote.subtype === "array" ? "]" : "}"}`;
  }
  truncated ||= text2.length > maxChars;
  text2 = redactTextUrls(text2);
  return { text: text2.slice(0, maxChars), truncated: truncated || text2.length > maxChars };
};
var formatConsoleEvent = (method, params, id) => {
  if (!["Runtime.consoleAPICalled", "Runtime.exceptionThrown"].includes(method)) return null;
  const event = params ?? {};
  const exception = method === "Runtime.exceptionThrown";
  const details = event.exceptionDetails ?? {};
  const frames = exception ? details.stackTrace?.callFrames : event.stackTrace?.callFrames;
  const frame = Array.isArray(frames) ? frames[0] : null;
  const args = Array.isArray(event.args) ? event.args : [];
  const parts = exception ? [formatRemoteObject(details.exception ?? { type: "string", value: details.text })] : args.slice(0, 32).map((value) => formatRemoteObject(value));
  const text2 = parts.map((part) => part.text).join(" ");
  const levels = { debug: "debug", info: "info", warning: "warning", warn: "warning", error: "error", assert: "error" };
  const consoleType = boundedString(event.type, 64);
  const line = exception ? details.lineNumber ?? frame?.lineNumber : frame?.lineNumber;
  return {
    id: boundedString(id, 128),
    timestamp: Number.isFinite(event.timestamp) && event.timestamp >= 0 && event.timestamp <= 864e13 ? event.timestamp : Date.now(),
    level: exception ? "error" : Object.hasOwn(levels, consoleType) ? levels[consoleType] : "log",
    text: text2.slice(0, 4e3),
    source: redactUrl(exception ? details.url || frame?.url : frame?.url),
    line: Number.isInteger(line) && line >= 0 ? line : null,
    truncated: text2.length > 4e3 || parts.some((part) => part.truncated) || args.length > 32
  };
};
var redactJsonValue = (value) => {
  if (Array.isArray(value)) return value.map(redactJsonValue);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, sensitiveName(key) ? REDACTED : redactJsonValue(item)]));
};
var redactJsonBody = (text2) => {
  try {
    return JSON.stringify(redactJsonValue(JSON.parse(text2)), null, 2);
  } catch {
    return null;
  }
};
var normalizeBody = (body, base64Encoded, mimeType) => {
  const mime = boundedString(mimeType, 256).toLowerCase();
  const type = mime.split(";", 1)[0].trim();
  const unsupported = { text: null, truncated: false, supported: false };
  if (!/^text\/|^(?:application\/(?:json|javascript|x-javascript|xml|x-www-form-urlencoded)|[^/]+\/[^;]+\+(?:json|xml))$/.test(type)) return unsupported;
  if (/charset\s*=/.test(mime) && !/charset\s*=\s*["']?(?:utf-?8|us-ascii)(?:["';\s]|$)/.test(mime)) return unsupported;
  let text2 = boundedString(body, Infinity, null);
  if (text2 === null) return unsupported;
  let truncated = false;
  if (base64Encoded === true) {
    const prefix = text2.slice(0, 42672);
    if (text2.length % 4 !== 0 || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(prefix)) return unsupported;
    try {
      truncated = text2.length > prefix.length;
      text2 = new TextDecoder("utf-8", { fatal: true }).decode(Buffer.from(prefix, "base64"), { stream: truncated });
    } catch {
      return unsupported;
    }
  }
  if (type.endsWith("json") && text2) {
    const redacted = truncated ? null : redactJsonBody(text2);
    if (redacted === null) return unsupported;
    text2 = redacted;
  }
  truncated ||= text2.length > BODY_LIMIT;
  text2 = text2.slice(0, BODY_LIMIT + 1);
  if (type === "application/x-www-form-urlencoded") {
    text2 = text2.split("&").map((part) => {
      const equals = part.indexOf("=");
      if (equals < 0) return part;
      const key = new URLSearchParams(part).keys().next().value;
      return sensitiveName(key) ? `${part.slice(0, equals + 1)}${encodeURIComponent(REDACTED)}` : part;
    }).join("&");
  }
  return { text: text2.slice(0, BODY_LIMIT), truncated: truncated || text2.length > BODY_LIMIT, supported: true };
};

// src/i18n.ts
var LOCALES = ["en", "es"];
var match = (tag) => {
  const base = tag?.trim().toLowerCase().split(/[-_]/)[0];
  return LOCALES.find((one) => one === base) ?? null;
};
var pickLocale = (tag) => match(tag) ?? "en";
var current = "en";
var track = () => {
};
var getLocale = () => {
  track();
  return current;
};
var made = /* @__PURE__ */ new Map();
var cached = (kind, locale, options, make) => {
  const key = `${kind} ${locale} ${JSON.stringify(options)}`;
  if (!made.has(key)) made.set(key, make());
  return made.get(key);
};
var formatNumber = (value, { locale = getLocale(), ...options } = {}) => cached("n", locale, options, () => new Intl.NumberFormat(locale, options)).format(value);
var UNITS = [
  ["second", 60],
  ["minute", 60],
  ["hour", 24],
  ["day", 7],
  ["week", 4.35],
  ["month", 12],
  ["year", Number.POSITIVE_INFINITY]
];
var PLURAL = /\{(\w+), plural,((?:\s*=?\w+\s*\{(?:[^{}]|\{\w+\})*\})+)\s*\}/g;
var FORM = /(=?\w+)\s*\{((?:[^{}]|\{\w+\})*)\}/g;
var interpolate = (template, params = {}, locale = getLocale()) => template.replaceAll(PLURAL, (_, name, forms) => {
  const count = Number(params[name]);
  const rules = cached("p", locale, {}, () => new Intl.PluralRules(locale));
  const found = new Map([...forms.matchAll(FORM)].map(([, which, text2]) => [which, text2]));
  const form = found.get(`=${count}`) ?? found.get(rules.select(count)) ?? found.get("other");
  return (form ?? "").replaceAll("#", `{${name}}`);
}).replaceAll(/\{(\w+)\}/g, (whole, name) => {
  const value = params[name];
  if (value === void 0) return whole;
  return typeof value === "number" ? formatNumber(value, { locale }) : value;
});
var createTranslate = (dictionaries) => (key, params, locale = getLocale()) => interpolate(dictionaries[locale][key], params, locale);

// src/messages.en.ts
var en = {
  "common.cancel": "Cancel",
  "common.yes": "Yes",
  "common.no": "No",
  "nav.back": "Back",
  "nav.forward": "Forward",
  "nav.reload": "Reload",
  "nav.stop": "Stop loading",
  "dock.session": "Browser session",
  "dock.typingField": "Text to type into the page",
  "dock.address": "Address",
  "dock.pages": "Pages",
  "dock.newTab": "New tab",
  "dock.closeTab": "Close {page}",
  "dock.openForChat": "Open for this chat",
  "dock.openForChatTitle": "Open a browser for {chat}",
  "dock.project": "project",
  "dock.selectMenusOn": "Disable visible native select menus",
  "dock.selectMenusOff": "Show native select menus in the shared browser",
  "dock.devtoolsOpen": "Close Chrome DevTools and show the page",
  "dock.devtoolsClosed": "Open Chrome DevTools for this page",
  "dock.keyboardHide": "Hide the keyboard",
  "dock.keyboardType": "Type into the page with the keyboard",
  "dock.keyboardTakeControl": "Tap a field in the page to take control, then type into it",
  "dock.problems": "{errors, plural, one {# error} other {# errors}} and {warnings, plural, one {# warning} other {# warnings}} on this page.",
  "dock.problemsHide": "Hide the list.",
  "dock.problemsShow": "Show them under the address bar.",
  "dock.serviceStatus": "Service returned {status}",
  "dock.commandFailed": "Browser command failed",
  "dock.serviceUnavailable": "Browser service unavailable",
  "dock.typingFailed": "Typing failed",
  "dock.copyTooLong": "This text is too long to copy from the shared browser.",
  "dock.copySelectFirst": "Select text on the page to copy it.",
  "dock.copyReady": "The copied text is ready.",
  "viewport.group": "Viewport",
  "viewport.size": "Viewport size",
  "viewport.fit": "Fit panel",
  "viewport.mobile": "Mobile",
  "viewport.tablet": "Tablet",
  "viewport.desktop": "Desktop",
  "viewport.preset": "{name} {width} \xD7 {height}",
  "viewport.custom": "Custom size\u2026",
  "viewport.current": "Custom {width} \xD7 {height}",
  "viewport.rotate": "Rotate the viewport",
  "viewport.emulateMobile": "Emulate a mobile device",
  "viewport.width": "Viewport width",
  "viewport.height": "Viewport height",
  "viewport.pixels": "A whole number of pixels up to {max}",
  "viewport.apply": "Apply this size",
  "viewport.agentChose": "The agent chose this viewport. Pick another size to take it over.",
  "console.label": "Page errors and warnings",
  "console.header": "Errors and warnings since this page loaded. Browser inspector, under Extension pages, has the full console and network.",
  "console.list": "Errors and warnings since this page loaded",
  "console.error": "Error",
  "console.warning": "Warning",
  "console.empty": "No errors or warnings since this page loaded.",
  "dialog.label": "The page asks",
  "dialog.answer": "Answer",
  "dialog.ok": "OK",
  "dialog.confirm": "The page asks you to confirm",
  "status.ready": "Click or type in the page to take control. Enter an address and press Enter to navigate.",
  "status.waitingForChat": "Open this chat's browser or ask the agent to use openchamber_web",
  "status.waiting": "Ask the agent to open a page with openchamber_web",
  "status.waitingTitle": "The browser starts with the agent's first browser action in a chat, or when you open it for the chat you are viewing.",
  "status.youControl": "You have control of the page, so this toolbar acts on it too.",
  "status.otherControls": "Another viewer has control of the page. The toolbar works again once they hand it back.",
  "status.agent": "Waiting for the agent action to finish",
  "inspector.title": "Browser inspector",
  "inspector.starting": "Starting capture",
  "inspector.hint": "Capture starts when you open the inspector. Closing it clears captured data.",
  "inspector.emptyTitle": "Open a page in Server Browser to inspect it",
  "inspector.emptyBody": "The inspector follows the tab visible in Server Browser and checks again every two seconds.",
  "inspector.console": "Console",
  "inspector.consoleMessages": "Console messages",
  "inspector.runPlaceholder": "Run JavaScript in the page",
  "inspector.runLabel": "JavaScript to run in the page",
  "inspector.runHint": "Ctrl/Cmd+Enter to run. Enter adds a new line.",
  "inspector.network": "Network",
  "inspector.requests": "Captured requests",
  "inspector.details": "Request details",
  "inspector.method": "Method",
  "inspector.status": "Status",
  "inspector.url": "URL",
  "inspector.type": "Type",
  "inspector.size": "Size",
  "inspector.time": "Time",
  "inspector.filter": "Filter messages or requests",
  "inspector.filterLabel": "Filter inspector entries",
  "inspector.omitted": "Entries omitted: {n}",
  "inspector.debug": "Debug",
  "inspector.info": "Info",
  "inspector.log": "Log",
  "inspector.warning": "Warning",
  "inspector.error": "Error",
  "inspector.command": "Command",
  "inspector.result": "Result",
  "inspector.errorResult": "Error result",
  "inspector.truncated": "Truncated",
  "inspector.pending": "Pending",
  "inspector.failed": "Failed",
  "inspector.complete": "Complete",
  "inspector.cached": "{type} (cache)",
  "inspector.milliseconds": "{ms} ms",
  "inspector.closeDetails": "Close request details",
  "inspector.general": "General",
  "inspector.contentType": "Content type",
  "inspector.state": "State",
  "inspector.duration": "Duration",
  "inspector.transferred": "Transferred",
  "inspector.fromCache": "From cache",
  "inspector.failure": "Failure",
  "inspector.unavailable": "Unavailable",
  "inspector.noHeaders": "No headers available.",
  "inspector.requestHeaders": "Request headers",
  "inspector.responseHeaders": "Response headers",
  "inspector.bodies": "Bodies",
  "inspector.loadBodies": "Load bodies",
  "inspector.requestBody": "Request body",
  "inspector.responseBody": "Response body",
  "inspector.noBody": "No body available.",
  "inspector.previewTruncated": "Preview truncated.",
  "inspector.bodyNotRequested": "Bodies are loaded only when you request them.",
  "inspector.bodyUnavailable": "Bodies are no longer available for this request.",
  "inspector.bodyUnsupported": "Body preview is not supported for this response.",
  "inspector.noPage": "No browser page is visible",
  "inspector.captureFailed": "Could not start capture",
  "inspector.tryAgain": "Try again",
  "inspector.visibleTab": "the visible tab",
  "inspector.capturing": "Capturing {tab}",
  "inspector.capturingNewTab": "Capturing a new tab",
  "inspector.clear": "Clear",
  "inspector.previous": "Previous command",
  "inspector.next": "Next command",
  "inspector.run": "Run",
  "inspector.running": "Running",
  "inspector.tooLong": "Enter JavaScript with at most {max} characters.",
  "inspector.notCapturing": "The inspector is not capturing a page yet.",
  "inspector.evaluationTimeout": "JavaScript timed out. The page may still be running it.",
  "inspector.evaluationFailed": "Could not run the JavaScript. Try again.",
  "inspector.busy": "Another command is still running, or the JavaScript is too long.",
  "inspector.requestGone": "This request is no longer available.",
  "inspector.requestFailed": "Could not load request details. Try again.",
  "inspector.serviceStatus": "The browser service answered {status}",
  "inspectorError.unavailable": "The inspector needs an open browser tab",
  "inspectorError.invalidRequest": "The inspector request is invalid or another request is still running",
  "inspectorError.captureGone": "This inspector capture is no longer available",
  "inspectorError.evaluationFailed": "Could not run JavaScript in this page",
  "inspectorError.evaluationTimeout": "JavaScript evaluation exceeded the time limit",
  "inspectorError.requestGone": "This captured request is no longer available",
  "inspectorError.requestFailed": "Could not read the captured request",
  "inspectorError.captureFailed": "Could not start the browser inspector",
  "inspectorError.agentActive": "The agent is using the browser; run JavaScript once its action finishes",
  "section.memory": "Memory of the server's Chrome for {n, plural, one {one browser} other {# browsers}}, across all projects",
  "section.agentWorking": "Agent working",
  "section.youControl": "You have control",
  "section.idle": "Idle",
  "section.tabs": "{n, plural, one {# tab} other {# tabs}}",
  "section.chat": "chat {id}",
  "section.close": "Close",
  "section.closeConfirm": "Close it?",
  "section.noneInProject": "No browser in this project. The agent opens one with openchamber_web.",
  "section.noneYet": "No browser yet. The agent opens one with openchamber_web.",
  "menu.copy": "Copy",
  "menu.paste": "Paste",
  "notice.chromeStopped": "Chrome stopped unexpectedly. The next browser action in this chat starts a new browser.",
  "error.dockLocked": "Dock controls are available only while the shared surface is idle or to the viewer in control",
  "error.viewChanged": "The browser view changed before the dock command ran",
  "error.dialogOpen": "The page is waiting for an answer to its dialog; answer it in the panel first",
  "error.noScope": "No browser scope is available yet",
  "error.scopeGone": "The selected browser scope no longer exists",
  "error.scopeLimit": "The browser scope limit ({max}) is in use by chats active in the last minute; try again shortly",
  "error.alreadyClosed": "This browser is already closed",
  "error.tapToType": "Tap the page to take control, then type",
  "error.tabGone": "That tab is no longer open",
  "error.absoluteUrl": "Open an absolute http(s) URL",
  "error.navigationFailed": "Navigation failed: {reason}",
  "error.nothingBack": "There is nothing to go back to",
  "error.nothingForward": "There is nothing to go forward to",
  "error.noDialog": "The page has no dialog open",
  "error.chromeStopped": "Chrome for this chat stopped unexpectedly; retry the action to start a new browser",
  "error.chromeSandbox": 'Chrome could not start its sandbox. If the service runs in a container or as root, set "noSandbox": true in config.json and restart the extension',
  "error.cancelled": "Browser action was cancelled",
  "error.timeout": "The page did not respond in time",
  "error.unknown": "Unknown browser state"
};

// src/messages.es.ts
var es = {
  "common.cancel": "Cancelar",
  "common.yes": "S\xED",
  "common.no": "No",
  "nav.back": "Atr\xE1s",
  "nav.forward": "Adelante",
  "nav.reload": "Recargar",
  "nav.stop": "Detener la carga",
  "dock.session": "Sesi\xF3n del navegador",
  "dock.typingField": "Texto para escribir en la p\xE1gina",
  "dock.address": "Direcci\xF3n",
  "dock.pages": "P\xE1ginas",
  "dock.newTab": "Pesta\xF1a nueva",
  "dock.closeTab": "Cerrar {page}",
  "dock.openForChat": "Abrir para este chat",
  "dock.openForChatTitle": "Abrir un navegador para {chat}",
  "dock.project": "proyecto",
  "dock.selectMenusOn": "Desactivar los men\xFAs de selecci\xF3n nativos visibles",
  "dock.selectMenusOff": "Mostrar los men\xFAs de selecci\xF3n nativos en el navegador compartido",
  "dock.devtoolsOpen": "Cerrar las DevTools de Chrome y mostrar la p\xE1gina",
  "dock.devtoolsClosed": "Abrir las DevTools de Chrome para esta p\xE1gina",
  "dock.keyboardHide": "Ocultar el teclado",
  "dock.keyboardType": "Escribir en la p\xE1gina con el teclado",
  "dock.keyboardTakeControl": "Toca un campo de la p\xE1gina para tomar el control y luego escribe en \xE9l",
  "dock.problems": "{errors, plural, one {# error} other {# errores}} y {warnings, plural, one {# aviso} other {# avisos}} en esta p\xE1gina.",
  "dock.problemsHide": "Ocultar la lista.",
  "dock.problemsShow": "Mostrarlos bajo la barra de direcciones.",
  "dock.serviceStatus": "El servicio respondi\xF3 {status}",
  "dock.commandFailed": "Fall\xF3 la orden al navegador",
  "dock.serviceUnavailable": "El servicio del navegador no est\xE1 disponible",
  "dock.typingFailed": "No se pudo escribir",
  "dock.copyTooLong": "Este texto es demasiado largo para copiarlo desde el navegador compartido.",
  "dock.copySelectFirst": "Selecciona texto en la p\xE1gina para copiarlo.",
  "dock.copyReady": "El texto copiado est\xE1 listo.",
  "viewport.group": "Ventana",
  "viewport.size": "Tama\xF1o de la ventana",
  "viewport.fit": "Ajustar al panel",
  "viewport.mobile": "M\xF3vil",
  "viewport.tablet": "Tableta",
  "viewport.desktop": "Escritorio",
  "viewport.preset": "{name} {width} \xD7 {height}",
  "viewport.custom": "Otro tama\xF1o\u2026",
  "viewport.current": "Otro: {width} \xD7 {height}",
  "viewport.rotate": "Girar la ventana",
  "viewport.emulateMobile": "Emular un dispositivo m\xF3vil",
  "viewport.width": "Ancho de la ventana",
  "viewport.height": "Alto de la ventana",
  "viewport.pixels": "Un n\xFAmero entero de p\xEDxeles hasta {max}",
  "viewport.apply": "Aplicar este tama\xF1o",
  "viewport.agentChose": "El agente eligi\xF3 este tama\xF1o. Elige otro para tomarlo t\xFA.",
  "console.label": "Errores y avisos de la p\xE1gina",
  "console.header": "Errores y avisos desde que carg\xF3 esta p\xE1gina. Browser inspector, en P\xE1ginas de extensiones, tiene la consola y la red completas.",
  "console.list": "Errores y avisos desde que carg\xF3 esta p\xE1gina",
  "console.error": "Error",
  "console.warning": "Aviso",
  "console.empty": "Ning\xFAn error ni aviso desde que carg\xF3 esta p\xE1gina.",
  "dialog.label": "La p\xE1gina pregunta",
  "dialog.answer": "Respuesta",
  "dialog.ok": "Aceptar",
  "dialog.confirm": "La p\xE1gina te pide confirmar",
  "status.ready": "Haz clic o escribe en la p\xE1gina para tomar el control. Escribe una direcci\xF3n y pulsa Intro para ir a ella.",
  "status.waitingForChat": "Abre el navegador de este chat o pide al agente que use openchamber_web",
  "status.waiting": "Pide al agente que abra una p\xE1gina con openchamber_web",
  "status.waitingTitle": "El navegador arranca con la primera acci\xF3n del agente en un chat, o cuando lo abres para el chat que est\xE1s viendo.",
  "status.youControl": "Tienes el control de la p\xE1gina, as\xED que esta barra tambi\xE9n act\xFAa sobre ella.",
  "status.otherControls": "Otra persona tiene el control de la p\xE1gina. La barra vuelve a funcionar cuando lo devuelva.",
  "status.agent": "Esperando a que termine la acci\xF3n del agente",
  "inspector.title": "Inspector del navegador",
  "inspector.starting": "Iniciando la captura",
  "inspector.hint": "La captura empieza al abrir el inspector. Al cerrarlo se borra lo capturado.",
  "inspector.emptyTitle": "Abre una p\xE1gina en Server Browser para inspeccionarla",
  "inspector.emptyBody": "El inspector sigue la pesta\xF1a visible en Server Browser y vuelve a revisar cada dos segundos.",
  "inspector.console": "Consola",
  "inspector.consoleMessages": "Mensajes de la consola",
  "inspector.runPlaceholder": "Ejecuta JavaScript en la p\xE1gina",
  "inspector.runLabel": "JavaScript para ejecutar en la p\xE1gina",
  "inspector.runHint": "Ctrl/Cmd+Intro para ejecutar. Intro a\xF1ade una l\xEDnea.",
  "inspector.network": "Red",
  "inspector.requests": "Solicitudes capturadas",
  "inspector.details": "Detalles de la solicitud",
  "inspector.method": "M\xE9todo",
  "inspector.status": "Estado",
  "inspector.url": "URL",
  "inspector.type": "Tipo",
  "inspector.size": "Tama\xF1o",
  "inspector.time": "Tiempo",
  "inspector.filter": "Filtrar mensajes o solicitudes",
  "inspector.filterLabel": "Filtrar las entradas del inspector",
  "inspector.omitted": "Entradas omitidas: {n}",
  "inspector.debug": "Depuraci\xF3n",
  "inspector.info": "Info",
  "inspector.log": "Log",
  "inspector.warning": "Aviso",
  "inspector.error": "Error",
  "inspector.command": "Orden",
  "inspector.result": "Resultado",
  "inspector.errorResult": "Resultado con error",
  "inspector.truncated": "Recortado",
  "inspector.pending": "Pendiente",
  "inspector.failed": "Fallida",
  "inspector.complete": "Completa",
  "inspector.cached": "{type} (cach\xE9)",
  "inspector.milliseconds": "{ms} ms",
  "inspector.closeDetails": "Cerrar los detalles de la solicitud",
  "inspector.general": "General",
  "inspector.contentType": "Tipo de contenido",
  "inspector.state": "Situaci\xF3n",
  "inspector.duration": "Duraci\xF3n",
  "inspector.transferred": "Transferido",
  "inspector.fromCache": "De la cach\xE9",
  "inspector.failure": "Fallo",
  "inspector.unavailable": "No disponible",
  "inspector.noHeaders": "No hay encabezados.",
  "inspector.requestHeaders": "Encabezados de la solicitud",
  "inspector.responseHeaders": "Encabezados de la respuesta",
  "inspector.bodies": "Cuerpos",
  "inspector.loadBodies": "Cargar los cuerpos",
  "inspector.requestBody": "Cuerpo de la solicitud",
  "inspector.responseBody": "Cuerpo de la respuesta",
  "inspector.noBody": "No hay cuerpo.",
  "inspector.previewTruncated": "Vista previa recortada.",
  "inspector.bodyNotRequested": "Los cuerpos se cargan solo cuando los pides.",
  "inspector.bodyUnavailable": "Los cuerpos de esta solicitud ya no est\xE1n disponibles.",
  "inspector.bodyUnsupported": "No se puede previsualizar el cuerpo de esta respuesta.",
  "inspector.noPage": "No hay ninguna p\xE1gina del navegador visible",
  "inspector.captureFailed": "No se pudo iniciar la captura",
  "inspector.tryAgain": "Reintentar",
  "inspector.visibleTab": "la pesta\xF1a visible",
  "inspector.capturing": "Capturando {tab}",
  "inspector.capturingNewTab": "Capturando una pesta\xF1a nueva",
  "inspector.clear": "Limpiar",
  "inspector.previous": "Orden anterior",
  "inspector.next": "Orden siguiente",
  "inspector.run": "Ejecutar",
  "inspector.running": "Ejecutando",
  "inspector.tooLong": "Escribe JavaScript de {max} caracteres como m\xE1ximo.",
  "inspector.notCapturing": "El inspector todav\xEDa no est\xE1 capturando una p\xE1gina.",
  "inspector.evaluationTimeout": "El JavaScript super\xF3 el tiempo. Puede que la p\xE1gina a\xFAn lo est\xE9 ejecutando.",
  "inspector.evaluationFailed": "No se pudo ejecutar el JavaScript. Int\xE9ntalo de nuevo.",
  "inspector.busy": "Otra orden sigue en curso, o el JavaScript es demasiado largo.",
  "inspector.requestGone": "Esta solicitud ya no est\xE1 disponible.",
  "inspector.requestFailed": "No se pudieron cargar los detalles de la solicitud. Int\xE9ntalo de nuevo.",
  "inspector.serviceStatus": "El servicio del navegador respondi\xF3 {status}",
  "inspectorError.unavailable": "El inspector necesita una pesta\xF1a abierta del navegador",
  "inspectorError.invalidRequest": "La solicitud al inspector no es v\xE1lida u otra solicitud sigue en curso",
  "inspectorError.captureGone": "Esta captura del inspector ya no est\xE1 disponible",
  "inspectorError.evaluationFailed": "No se pudo ejecutar JavaScript en esta p\xE1gina",
  "inspectorError.evaluationTimeout": "La evaluaci\xF3n de JavaScript super\xF3 el tiempo l\xEDmite",
  "inspectorError.requestGone": "Esta solicitud capturada ya no est\xE1 disponible",
  "inspectorError.requestFailed": "No se pudo leer la solicitud capturada",
  "inspectorError.captureFailed": "No se pudo iniciar el inspector del navegador",
  "inspectorError.agentActive": "El agente est\xE1 usando el navegador; ejecuta JavaScript cuando termine su acci\xF3n",
  "section.memory": "Memoria del Chrome del servidor para {n, plural, one {un navegador} other {# navegadores}}, en todos los proyectos",
  "section.agentWorking": "El agente trabaja",
  "section.youControl": "Tienes el control",
  "section.idle": "Inactivo",
  "section.tabs": "{n, plural, one {# pesta\xF1a} other {# pesta\xF1as}}",
  "section.chat": "chat {id}",
  "section.close": "Cerrar",
  "section.closeConfirm": "\xBFCerrarlo?",
  "section.noneInProject": "Ning\xFAn navegador en este proyecto. El agente abre uno con openchamber_web.",
  "section.noneYet": "Todav\xEDa no hay navegador. El agente abre uno con openchamber_web.",
  "menu.copy": "Copiar",
  "menu.paste": "Pegar",
  "notice.chromeStopped": "Chrome se detuvo inesperadamente. La pr\xF3xima acci\xF3n del navegador en este chat abre uno nuevo.",
  "error.dockLocked": "Los controles de la barra solo funcionan mientras nadie usa la superficie compartida, o para quien tiene el control",
  "error.viewChanged": "La vista del navegador cambi\xF3 antes de que se ejecutara la orden",
  "error.dialogOpen": "La p\xE1gina espera una respuesta a su di\xE1logo; resp\xF3ndelo primero en el panel",
  "error.noScope": "Todav\xEDa no hay ning\xFAn navegador disponible",
  "error.scopeGone": "El navegador elegido ya no existe",
  "error.scopeLimit": "El l\xEDmite de navegadores ({max}) est\xE1 ocupado por chats activos en el \xFAltimo minuto; int\xE9ntalo de nuevo en un momento",
  "error.alreadyClosed": "Este navegador ya est\xE1 cerrado",
  "error.tapToType": "Toca la p\xE1gina para tomar el control y luego escribe",
  "error.tabGone": "Esa pesta\xF1a ya no est\xE1 abierta",
  "error.absoluteUrl": "Abre una URL http(s) absoluta",
  "error.navigationFailed": "Fall\xF3 la navegaci\xF3n: {reason}",
  "error.nothingBack": "No hay nada a lo que volver",
  "error.nothingForward": "No hay nada a lo que avanzar",
  "error.noDialog": "La p\xE1gina no tiene ning\xFAn di\xE1logo abierto",
  "error.chromeStopped": "El Chrome de este chat se detuvo inesperadamente; repite la acci\xF3n para abrir un navegador nuevo",
  "error.chromeSandbox": 'Chrome no pudo iniciar su sandbox. Si el servicio corre en un contenedor o como root, pon "noSandbox": true en config.json y reinicia la extensi\xF3n',
  "error.cancelled": "Se cancel\xF3 la acci\xF3n del navegador",
  "error.timeout": "La p\xE1gina no respondi\xF3 a tiempo",
  "error.unknown": "Estado del navegador desconocido"
};

// src/messages.ts
var t = createTranslate({ en, es });

// src/phrase.js
var PhraseError = class extends Error {
  constructor(key, params) {
    super(t(key, params, "en"));
    this.key = key;
    this.params = params;
  }
  say(locale) {
    return t(this.key, this.params, locale);
  }
};

// src/inspector.js
var MAX_CONSOLE_ROWS = 300;
var MAX_NETWORK_ROWS = 200;
var MAX_CAPTURE_BYTES = 2 * 1024 * 1024;
var MAX_BATCH_BYTES = 48 * 1024;
var MAX_BATCH_ROWS = 32;
var MAX_REPLY_BYTES = 64 * 1024;
var MAX_EXPRESSION_CHARS = 16e3;
var OPERATION_TIMEOUT_MS = 5e3;
var CAPTURE_IDLE_MS = 3e4;
var MESSAGES = Object.freeze({
  UNAVAILABLE: "inspectorError.unavailable",
  INVALID_REQUEST: "inspectorError.invalidRequest",
  CAPTURE_GONE: "inspectorError.captureGone",
  EVALUATION_FAILED: "inspectorError.evaluationFailed",
  EVALUATION_TIMEOUT: "inspectorError.evaluationTimeout",
  REQUEST_GONE: "inspectorError.requestGone",
  REQUEST_FAILED: "inspectorError.requestFailed",
  CAPTURE_FAILED: "inspectorError.captureFailed",
  AGENT_ACTIVE: "inspectorError.agentActive",
  DIALOG_OPEN: "error.dialogOpen"
});
var InspectorError = class extends PhraseError {
  constructor(code) {
    super(MESSAGES[code]);
    this.code = code;
  }
};
var byteLength = (value) => Buffer.byteLength(JSON.stringify(value), "utf8");
var finiteOrNull = (value) => Number.isFinite(value) && value >= 0 ? value : null;
var fitReply = (message) => {
  while (byteLength(message) >= MAX_REPLY_BYTES) {
    message.truncated = true;
    if (message.requestHeaders?.length || message.responseHeaders?.length) {
      const headers = message.requestHeaders.length >= message.responseHeaders.length ? message.requestHeaders : message.responseHeaders;
      headers.pop();
    } else if (message.requestBody?.length || message.responseBody?.length) {
      const key = (message.requestBody?.length ?? 0) >= (message.responseBody?.length ?? 0) ? "requestBody" : "responseBody";
      message[key] = message[key].slice(0, Math.floor(message[key].length / 2));
    } else {
      message.text = message.text.slice(0, Math.floor(message.text.length / 2));
    }
  }
  return message;
};
var withDeadline = (operation) => new Promise((resolve) => {
  const timer = setTimeout(() => resolve({ timedOut: true }), OPERATION_TIMEOUT_MS);
  timer.unref?.();
  operation.then((value) => resolve({ value }), (error) => resolve({ error })).finally(() => clearTimeout(timer));
});
var createCapture = ({ captureId, tab, startedAt }) => {
  const consoleRows = /* @__PURE__ */ new Map();
  const networkRows = /* @__PURE__ */ new Map();
  const activeRequests = /* @__PURE__ */ new Map();
  let revision = 0;
  let retainedBytes = 0;
  let nextId = 0;
  let droppedConsole = 0;
  let droppedNetwork = 0;
  const store = (rows, entry) => {
    const previous = rows.get(entry.row.id);
    if (previous) retainedBytes -= previous.bytes;
    revision += 1;
    const stored = { ...entry, revision, bytes: byteLength(entry) };
    rows.delete(entry.row.id);
    rows.set(entry.row.id, stored);
    retainedBytes += stored.bytes;
  };
  const evict = (rows, id) => {
    const entry = rows.get(id);
    if (!entry) return;
    rows.delete(id);
    retainedBytes -= entry.bytes;
    if (rows === networkRows) {
      if (activeRequests.get(entry.requestId) === id) activeRequests.delete(entry.requestId);
      droppedNetwork += 1;
    } else {
      droppedConsole += 1;
    }
  };
  const trim = () => {
    while (consoleRows.size > MAX_CONSOLE_ROWS) evict(consoleRows, consoleRows.keys().next().value);
    while (networkRows.size > MAX_NETWORK_ROWS) evict(networkRows, networkRows.keys().next().value);
    while (retainedBytes > MAX_CAPTURE_BYTES && (consoleRows.size || networkRows.size)) {
      const rows = consoleRows.size ? consoleRows : networkRows;
      evict(rows, rows.keys().next().value);
    }
  };
  const completeResponse = (entry, response, timestamp, state = "pending") => {
    const headers = formatHeaders(response?.headers);
    return {
      ...entry,
      responseHeaders: headers.headers,
      truncated: entry.truncated || headers.truncated,
      row: {
        ...entry.row,
        status: Number.isInteger(response?.status) ? finiteOrNull(response.status) : null,
        statusText: boundedString(response?.statusText, 128),
        mimeType: boundedString(response?.mimeType, 128),
        encodedBytes: finiteOrNull(response?.encodedDataLength),
        state,
        durationMs: state === "complete" && Number.isFinite(timestamp) ? finiteOrNull(Math.max(0, (timestamp - entry.started) * 1e3)) : null,
        fromCache: entry.row.fromCache || response?.fromDiskCache === true || response?.fromServiceWorker === true || response?.fromPrefetchCache === true
      }
    };
  };
  const event = (method, params) => {
    if (method === "Runtime.consoleAPICalled" || method === "Runtime.exceptionThrown") {
      if (Number.isFinite(params?.timestamp) && params.timestamp < startedAt) return;
      const row = formatConsoleEvent(method, params, `${captureId}:c${++nextId}`);
      if (!row) return;
      store(consoleRows, { row });
      trim();
      return;
    }
    const requestId = boundedString(params?.requestId, 129);
    if (!requestId || requestId.length > 128) return;
    const current2 = networkRows.get(activeRequests.get(requestId));
    if (method === "Network.requestWillBeSent") {
      if (!params.request || !Number.isFinite(params.timestamp)) return;
      if (current2) {
        if (!params.redirectResponse) return;
        store(networkRows, { ...completeResponse(current2, params.redirectResponse, params.timestamp, "complete"), redirected: true });
      }
      const headers = formatHeaders(params.request.headers);
      const timestamp = params.wallTime * 1e3;
      const row = {
        id: `${captureId}:n${++nextId}`,
        timestamp: Number.isFinite(timestamp) && timestamp >= 0 && timestamp <= 864e13 ? timestamp : Date.now(),
        method: boundedString(params.request.method, 128),
        url: redactUrl(params.request.url),
        resourceType: boundedString(params.type, 128),
        status: null,
        statusText: "",
        mimeType: "",
        durationMs: null,
        encodedBytes: null,
        state: "pending",
        failureText: null,
        fromCache: false
      };
      activeRequests.set(requestId, row.id);
      store(networkRows, {
        row,
        requestId,
        started: params.timestamp,
        requestHeaders: headers.headers,
        responseHeaders: [],
        hasPostData: params.request.hasPostData === true,
        redirected: false,
        truncated: headers.truncated
      });
      trim();
      return;
    }
    if (!current2) return;
    if (method === "Network.responseReceived") {
      store(networkRows, completeResponse(current2, params.response, params.timestamp));
    } else if (method === "Network.requestServedFromCache") {
      store(networkRows, { ...current2, row: { ...current2.row, fromCache: true } });
    } else if (method === "Network.loadingFinished" || method === "Network.loadingFailed") {
      const failed = method === "Network.loadingFailed";
      const networkError = boundedString(params.errorText, 1024);
      store(networkRows, {
        ...current2,
        row: {
          ...current2.row,
          state: failed ? "failed" : "complete",
          encodedBytes: failed ? current2.row.encodedBytes : finiteOrNull(params.encodedDataLength),
          durationMs: Number.isFinite(params.timestamp) ? finiteOrNull(Math.max(0, (params.timestamp - current2.started) * 1e3)) : null,
          failureText: failed ? params.canceled === true ? "Request canceled" : /^net::ERR_[A-Z0-9_]+$/.test(networkError) ? networkError : params.blockedReason ? "Request blocked" : "Request failed" : null
        }
      });
    } else {
      return;
    }
    trim();
  };
  const batch = (after) => {
    const changed = [...consoleRows.values(), ...networkRows.values()].filter((entry) => entry.revision > after).sort((left, right) => left.revision - right.revision);
    const reply = { cursor: after, more: false, console: [], network: [], droppedConsole, droppedNetwork };
    let bytes = byteLength(reply);
    for (const entry of changed) {
      const rowBytes = byteLength(entry.row) + 1;
      if (reply.console.length + reply.network.length === MAX_BATCH_ROWS || bytes + rowBytes > MAX_BATCH_BYTES) {
        reply.more = true;
        break;
      }
      (consoleRows.get(entry.row.id) === entry ? reply.console : reply.network).push(entry.row);
      reply.cursor = entry.revision;
      bytes += rowBytes;
    }
    return reply;
  };
  const clear = (scope) => {
    const rows = scope === "console" ? consoleRows : networkRows;
    for (const entry of rows.values()) retainedBytes -= entry.bytes;
    rows.clear();
    if (scope === "console") droppedConsole = 0;
    else {
      activeRequests.clear();
      droppedNetwork = 0;
    }
  };
  return {
    captureId,
    tab,
    event,
    batch,
    clear,
    request: (entryId) => networkRows.get(entryId) ?? null
  };
};
var createInspector = ({ send }) => {
  const captures = /* @__PURE__ */ new Map();
  const networkUsers = /* @__PURE__ */ new Map();
  const end = (capture) => {
    if (captures.get(capture.captureId) !== capture) return;
    captures.delete(capture.captureId);
    clearTimeout(capture.idleTimer);
    const users = (networkUsers.get(capture.tab.sessionId) ?? 1) - 1;
    if (users > 0) {
      networkUsers.set(capture.tab.sessionId, users);
      return;
    }
    networkUsers.delete(capture.tab.sessionId);
    void send(capture.tab.sessionId, "Network.disable").catch(() => {
    });
  };
  const keepAlive = (capture) => {
    clearTimeout(capture.idleTimer);
    capture.idleTimer = setTimeout(() => end(capture), CAPTURE_IDLE_MS);
    capture.idleTimer.unref?.();
  };
  const requireCapture = (captureId) => {
    const capture = captures.get(captureId);
    if (!capture) throw new InspectorError("CAPTURE_GONE");
    keepAlive(capture);
    return capture;
  };
  return {
    async start(tab) {
      if (!tab) throw new InspectorError("UNAVAILABLE");
      const capture = createCapture({ captureId: crypto2.randomUUID(), tab, startedAt: Date.now() });
      capture.navigationRevision = 0;
      capture.evaluating = false;
      capture.reading = false;
      const users = networkUsers.get(tab.sessionId) ?? 0;
      networkUsers.set(tab.sessionId, users + 1);
      captures.set(capture.captureId, capture);
      keepAlive(capture);
      if (users === 0) {
        try {
          await send(tab.sessionId, "Network.enable");
        } catch {
          end(capture);
          throw new InspectorError("CAPTURE_FAILED");
        }
      }
      return { captureId: capture.captureId };
    },
    // Page events of every tab; each capture keeps its own tab's.
    event(sessionId, method, params) {
      for (const capture of captures.values()) {
        if (capture.tab.sessionId !== sessionId) continue;
        const mainNavigation = method === "Page.frameNavigated" && params?.frame && !params.frame.parentId;
        if (mainNavigation || method === "Runtime.executionContextsCleared" || method === "Page.navigatedWithinDocument" && params?.frameId === capture.tab.mainFrameId) {
          capture.navigationRevision += 1;
        }
        capture.event(method, params);
      }
    },
    events(captureId, after) {
      const capture = requireCapture(captureId);
      return { ...capture.batch(after), tab: { id: capture.tab.targetId, url: capture.tab.url, title: capture.tab.title } };
    },
    clear(captureId, scope) {
      requireCapture(captureId).clear(scope);
    },
    stop(captureId) {
      const capture = captures.get(captureId);
      if (capture) end(capture);
    },
    // The tab went away or another one came forward.
    endTab(sessionId) {
      for (const capture of [...captures.values()]) if (capture.tab.sessionId === sessionId) end(capture);
    },
    async evaluate(captureId, expression) {
      const capture = requireCapture(captureId);
      if (typeof expression !== "string" || expression.length > MAX_EXPRESSION_CHARS || capture.evaluating) {
        throw new InspectorError("INVALID_REQUEST");
      }
      capture.evaluating = true;
      const navigationRevision = capture.navigationRevision;
      const { sessionId } = capture.tab;
      const objectGroup = `openchamber-inspector-${crypto2.randomUUID()}`;
      const release = () => {
        void send(sessionId, "Runtime.releaseObjectGroup", { objectGroup }).catch(() => {
        });
      };
      const pending = (async () => {
        let result2 = await send(sessionId, "Runtime.evaluate", {
          expression,
          objectGroup,
          awaitPromise: true,
          returnByValue: false,
          generatePreview: true,
          timeout: 1e3,
          silent: true,
          replMode: true,
          includeCommandLineAPI: true
        });
        if (result2?.result?.subtype === "promise" && !result2.exceptionDetails) {
          result2 = await send(sessionId, "Runtime.awaitPromise", {
            promiseObjectId: result2.result.objectId,
            returnByValue: false,
            generatePreview: true
          });
        }
        return result2;
      })();
      pending.finally(release).catch(() => {
      });
      const outcome = await withDeadline(pending);
      capture.evaluating = false;
      if (outcome.timedOut) throw new InspectorError("EVALUATION_TIMEOUT");
      if (outcome.error) {
        throw new InspectorError(/timed out|timeout|execution was terminated/i.test(boundedString(outcome.error.message, 512)) ? "EVALUATION_TIMEOUT" : "EVALUATION_FAILED");
      }
      const result = outcome.value;
      if (captures.get(captureId) !== capture || capture.navigationRevision !== navigationRevision || !result?.result && !result?.exceptionDetails) {
        throw new InspectorError("EVALUATION_FAILED");
      }
      const exception = result.exceptionDetails;
      const formatted = formatRemoteObject(exception?.exception ?? (exception ? { type: "string", value: exception.text } : result.result), 8e3);
      return fitReply({ ...formatted, isError: Boolean(exception) });
    },
    async request(captureId, entryId, includeBody) {
      const capture = requireCapture(captureId);
      if (capture.reading) throw new InspectorError("INVALID_REQUEST");
      const entry = capture.request(entryId);
      if (!entry) throw new InspectorError("REQUEST_GONE");
      const response = {
        entryId,
        requestHeaders: entry.requestHeaders.slice(),
        responseHeaders: entry.responseHeaders.slice(),
        requestBody: null,
        responseBody: null,
        bodyState: "not-requested",
        truncated: entry.truncated
      };
      if (!includeBody) return fitReply(response);
      if (entry.redirected) return fitReply({ ...response, bodyState: "unsupported" });
      capture.reading = true;
      const { sessionId } = capture.tab;
      const outcome = await withDeadline((async () => {
        let unavailable = false;
        let unsupported = false;
        const requestMime = entry.requestHeaders.find((header) => header.name.toLowerCase() === "content-type")?.value ?? "";
        if (entry.hasPostData && !normalizeBody("", false, requestMime).supported) unsupported = true;
        else if (entry.hasPostData) {
          try {
            const result = await send(sessionId, "Network.getRequestPostData", { requestId: entry.requestId });
            const body = normalizeBody(result.postData, false, requestMime);
            response.requestBody = body.text;
            response.truncated ||= body.truncated;
            unsupported ||= !body.supported;
          } catch {
            unavailable = true;
          }
        }
        const current2 = capture.request(entryId);
        if (!current2) throw new InspectorError("REQUEST_GONE");
        if (current2.redirected) return { ...response, requestBody: null, bodyState: "unsupported" };
        if (current2.row.state !== "complete") unavailable = true;
        else if (!normalizeBody("", false, current2.row.mimeType).supported) unsupported = true;
        else {
          try {
            const result = await send(sessionId, "Network.getResponseBody", { requestId: entry.requestId });
            const body = normalizeBody(result.body, result.base64Encoded, current2.row.mimeType);
            response.responseBody = body.text;
            response.truncated ||= body.truncated;
            unsupported ||= !body.supported;
          } catch {
            unavailable = true;
          }
        }
        response.bodyState = unavailable ? "unavailable" : unsupported ? "unsupported" : "available";
        return response;
      })());
      capture.reading = false;
      if (outcome.error instanceof InspectorError) throw outcome.error;
      if (outcome.timedOut || outcome.error || captures.get(captureId) !== capture || !capture.request(entryId)) {
        throw new InspectorError("REQUEST_FAILED");
      }
      return fitReply(outcome.value);
    },
    close() {
      for (const capture of [...captures.values()]) end(capture);
    }
  };
};

// src/viewports.js
var PRESETS = Object.freeze({
  mobile: Object.freeze({ width: 390, height: 844, mobile: true }),
  tablet: Object.freeze({ width: 768, height: 1024, mobile: false }),
  desktop: Object.freeze({ width: 1440, height: 900, mobile: false })
});
var MAX_VIEWPORT_DIMENSION = 3840;
var viewerScale = (ratio) => Number.isFinite(ratio) ? Math.min(3, Math.max(1, Math.round(ratio))) : 1;
var presetViewport = (mode) => PRESETS[mode] ?? null;
var MIN_FIT_HEIGHT = 480;
var fitPanel = ({ width, height }) => ({ width, height: Math.max(MIN_FIT_HEIGHT, height) });
var viewportSummary = ({ width, height }) => {
  for (const [mode, preset] of Object.entries(PRESETS)) {
    if (preset.width === width && preset.height === height) return { mode, width, height };
  }
  return { mode: "custom", width, height };
};
var cssDimension = (value, devicePixelRatio) => Math.min(
  MAX_VIEWPORT_DIMENSION,
  Math.max(1, Math.round(value / devicePixelRatio))
);
var cssSize = ({ width, height }, devicePixelRatio) => ({
  width: cssDimension(width, devicePixelRatio),
  height: cssDimension(height, devicePixelRatio)
});
var applyViewport = (cdp, sessionId, viewport) => cdp.sendSession(sessionId, "Emulation.setDeviceMetricsOverride", {
  width: viewport.width,
  height: viewport.height,
  deviceScaleFactor: viewport.deviceScaleFactor ?? 1,
  mobile: viewport.mobile
});

// src/browser-manager.js
var DEFAULT_MAX_SCOPES = 4;
var DEFAULT_IDLE_MS = 5 * 6e4;
var IDLE_SWEEP_INTERVAL_MS = 6e4;
var EVICTABLE_AFTER_MS = 6e4;
var scopeId = ({ directory, sessionId }) => JSON.stringify([directory, sessionId]);
var knownScope = (context) => context && typeof context.directory === "string" && context.directory.length > 0 && typeof context.sessionId === "string" && context.sessionId.length > 0;
var createBrowserManager = ({
  createRuntime,
  maxScopes = DEFAULT_MAX_SCOPES,
  idleMs = DEFAULT_IDLE_MS,
  now = Date.now,
  setTimer = setTimeout,
  clearTimer = clearTimeout,
  // Called with the chats that have a browser whenever one opens or closes.
  onSessionsChanged = () => {
  }
}) => {
  if (typeof createRuntime !== "function") throw new Error("createBrowserManager requires a runtime factory");
  if (!Number.isInteger(maxScopes) || maxScopes < 1) throw new Error("maxScopes must be a positive integer");
  const scopes = /* @__PURE__ */ new Map();
  let selectedScopeId = null;
  let controller = "none";
  let controllingViewer = null;
  let operationQueue = Promise.resolve();
  let frameState = null;
  let frameSequence = 0;
  let viewGeneration = 0;
  const frameControllers = /* @__PURE__ */ new Set();
  const selectionWaiters = /* @__PURE__ */ new Set();
  let surfaceViewport = null;
  let surfaceSize = null;
  let devicePixelRatio = null;
  let viewerTheme = null;
  let closed2 = false;
  let notice = null;
  const enqueue = (operation) => {
    const pending = operationQueue.catch(() => {
    }).then(operation);
    operationQueue = pending;
    return pending;
  };
  const touch = (entry) => {
    if (entry) entry.lastActivityAt = now();
  };
  const selected = () => selectedScopeId ? scopes.get(selectedScopeId) ?? null : null;
  let view = { key: null, firstSequence: 1 };
  const observeView = () => {
    const entry = selected();
    const key = entry ? JSON.stringify([entry.id, entry.runtime.tabs?.find((tab) => tab.active)?.id ?? null, entry.runtime.devtoolsOpen === true]) : null;
    if (key !== view.key) view = { key, firstSequence: frameSequence + 1 };
  };
  const shownEarlierView = (frameSeq) => {
    observeView();
    return Number.isInteger(frameSeq) && frameSeq > 0 && frameSeq < view.firstSequence;
  };
  const finishSelectionWaiter = (waiter, error = null) => {
    if (!selectionWaiters.delete(waiter)) return;
    clearTimeout(waiter.timer);
    waiter.signal?.removeEventListener("abort", waiter.onAbort);
    if (error) waiter.reject(error);
    else waiter.resolve(null);
  };
  const select = (entry) => {
    if (selectedScopeId === entry.id) return;
    for (const pending of frameControllers) pending.abort();
    selectedScopeId = entry.id;
    frameState = null;
    viewGeneration += 1;
    for (const waiter of selectionWaiters) finishSelectionWaiter(waiter);
  };
  const reportSessions = () => onSessionsChanged(Array.from(scopes.values(), (entry) => entry.sessionId));
  const removeScope = (entry) => {
    scopes.delete(entry.id);
    reportSessions();
    if (selectedScopeId === entry.id) {
      for (const pending of frameControllers) pending.abort();
      selectedScopeId = null;
      frameState = null;
      viewGeneration += 1;
    }
    return entry.runtime.close();
  };
  const selectLatest = () => {
    if (selectedScopeId) return null;
    const latest = [...scopes.values()].reduce((best, candidate) => !best || candidate.lastActivityAt > best.lastActivityAt ? candidate : best, null);
    if (!latest) return null;
    select(latest);
    return surfaceSize ? latest.runtime.surfaceResize(surfaceSize).catch(() => {
    }) : null;
  };
  const ensureScope = async (context) => {
    if (!knownScope(context)) {
      throw new Error("Browser actions require both project and chat context; this host did not provide them");
    }
    const id = scopeId(context);
    const existing = scopes.get(id);
    if (existing) {
      return existing;
    }
    if (scopes.size >= maxScopes) {
      const oldest = [...scopes.values()].filter((candidate) => now() - candidate.lastActivityAt >= EVICTABLE_AFTER_MS).reduce((best, candidate) => !best || candidate.lastActivityAt < best.lastActivityAt ? candidate : best, null);
      if (!oldest) {
        throw new PhraseError("error.scopeLimit", { max: maxScopes });
      }
      await removeScope(oldest);
      if (closed2) throw new Error("Browser manager is closed");
    }
    const entry = {
      id,
      directory: context.directory,
      sessionId: context.sessionId,
      runtime: createRuntime(context),
      lastActivityAt: now(),
      // Times the user handed this browser back; the handback wait compares them.
      handbacks: 0
    };
    scopes.set(id, entry);
    reportSessions();
    if (notice && scopeId(notice) === id) notice = null;
    entry.runtime.onDead(() => enqueue(async () => {
      if (scopes.get(id) !== entry) return;
      notice = {
        directory: entry.directory,
        sessionId: entry.sessionId,
        key: "notice.chromeStopped"
      };
      await removeScope(entry);
      await selectLatest();
    }).catch(() => {
    }));
    entry.runtime.onTabsChanged(() => {
      if (selectedScopeId === entry.id) viewGeneration += 1;
    });
    if (!selectedScopeId) {
      select(entry);
      if (surfaceSize) await entry.runtime.surfaceResize(surfaceSize);
    }
    return entry;
  };
  const requireSelected = () => {
    const entry = selected();
    if (!entry) throw new PhraseError("error.noScope");
    return entry;
  };
  const requireInspectable = () => {
    const entry = selected();
    if (!entry) throw new InspectorError("UNAVAILABLE");
    touch(entry);
    return entry;
  };
  const requireDockAccess = ({ viewer = null, frameSeq = null } = {}) => {
    if (controller !== "none" && !(controller === "user" && viewer !== null && viewer === controllingViewer)) {
      throw new PhraseError("error.dockLocked");
    }
    if (shownEarlierView(frameSeq)) throw new PhraseError("error.viewChanged");
  };
  const requireGeneration = (expectedGeneration) => {
    if (expectedGeneration !== viewGeneration) {
      throw new PhraseError("error.viewChanged");
    }
  };
  const requireNoDialog = (entry, error = new PhraseError("error.dialogOpen")) => {
    if (entry.runtime.dialog) throw error;
    return entry;
  };
  const dockCommand = (name, parameters, expectedGeneration, access) => enqueue(async () => {
    requireDockAccess(access);
    requireGeneration(expectedGeneration);
    const entry = requireSelected();
    touch(entry);
    await entry.runtime.command(name, parameters);
  });
  let sweepTimer = null;
  const sweepIdleScopes = () => enqueue(async () => {
    const cutoff = now() - idleMs;
    await Promise.all([...scopes.values()].filter((entry) => entry.lastActivityAt <= cutoff).map(removeScope));
    await selectLatest();
  });
  const scheduleSweep = () => {
    if (closed2) return;
    sweepTimer = setTimer(() => {
      sweepTimer = null;
      void sweepIdleScopes().catch(() => {
      }).finally(scheduleSweep);
    }, IDLE_SWEEP_INTERVAL_MS);
    sweepTimer?.unref?.();
  };
  scheduleSweep();
  return {
    get agentActive() {
      return selected()?.runtime.agentActive === true;
    },
    perform(action, parameters, signal, context) {
      return enqueue(async () => {
        if (closed2) throw new Error("Browser manager is closed");
        if (controller === "user") {
          throw new Error(`The user controls the browser. Wait for them to hand control back: the openchamber tool's wait.start with source "server-browser/handback" wakes this chat when they do.`);
        }
        const entry = await ensureScope(context);
        touch(entry);
        try {
          return await entry.runtime.perform(action, parameters, signal);
        } finally {
          touch(entry);
        }
      });
    },
    state({ viewer = null } = {}, { problems = false, locale = "en" } = {}) {
      return {
        controller,
        // Whether the viewer asking holds control, so its dock can act.
        viewerInControl: controller === "user" && viewer !== null && viewer === controllingViewer,
        selectedScopeId,
        generation: viewGeneration,
        notice: notice ? { directory: notice.directory, sessionId: notice.sessionId, message: t(notice.key, {}, locale) } : null,
        copy: selected()?.runtime.copyRequest ?? null,
        // The visible tab's errors and warnings, only for a dock whose console is open.
        ...problems ? { consoleProblems: selected()?.runtime.consoleProblems?.() ?? [] } : {},
        scopes: Array.from(scopes.values(), (entry) => ({
          id: entry.id,
          directory: entry.directory,
          sessionId: entry.sessionId,
          selected: entry.id === selectedScopeId,
          url: entry.runtime.url ?? "about:blank",
          title: entry.runtime.title ?? "",
          isLoading: entry.runtime.isLoading === true,
          canGoBack: entry.runtime.canGoBack === true,
          canGoForward: entry.runtime.canGoForward === true,
          nativeSelectCompatibility: entry.runtime.nativeSelectCompatibility === true,
          nativeSelectCompatibilityError: entry.runtime.nativeSelectCompatibilityError ?? "",
          devtools: entry.runtime.devtoolsOpen === true,
          tabs: entry.runtime.tabs ?? [],
          viewport: entry.runtime.viewportState ?? null,
          problems: entry.runtime.problemCounts ?? { errors: 0, warnings: 0 },
          agentActive: entry.runtime.agentActive === true,
          chromePid: entry.runtime.chromePid ?? null,
          handbacks: entry.handbacks,
          dialog: entry.runtime.dialog ?? null
        }))
      };
    },
    // From the Work Status section, after the user confirmed. Not queued behind
    // an agent action: closing Chrome ends that action instead of waiting for it.
    closeScope(id) {
      const entry = scopes.get(id);
      if (!entry) return Promise.reject(new PhraseError("error.alreadyClosed"));
      return Promise.all([removeScope(entry), selectLatest()]);
    },
    // A viewer opens the browser of the chat it is looking at, before any agent
    // action. The dock reports that chat; the host does not attest it per request.
    openScope(context, expectedGeneration, access) {
      return enqueue(async () => {
        if (closed2) throw new Error("Browser manager is closed");
        requireDockAccess(access);
        requireGeneration(expectedGeneration);
        const entry = await ensureScope(context);
        touch(entry);
        if (selectedScopeId === entry.id) return;
        if (surfaceSize) await entry.runtime.surfaceResize(surfaceSize);
        requireDockAccess(access);
        select(entry);
        notice = null;
      });
    },
    selectScope(id, expectedGeneration, access) {
      return enqueue(async () => {
        requireDockAccess(access);
        requireGeneration(expectedGeneration);
        const entry = scopes.get(id);
        if (!entry) throw new PhraseError("error.scopeGone");
        if (surfaceSize) await entry.runtime.surfaceResize(surfaceSize);
        requireDockAccess(access);
        requireGeneration(expectedGeneration);
        select(entry);
        touch(entry);
        notice = null;
      });
    },
    navigate(url, expectedGeneration, access) {
      return dockCommand("navigate", { url }, expectedGeneration, access);
    },
    reload(expectedGeneration, access) {
      return dockCommand("reload", {}, expectedGeneration, access);
    },
    back(expectedGeneration, access) {
      return dockCommand("back", {}, expectedGeneration, access);
    },
    forward(expectedGeneration, access) {
      return dockCommand("forward", {}, expectedGeneration, access);
    },
    stop(expectedGeneration, access) {
      return dockCommand("stop", {}, expectedGeneration, access);
    },
    newTab(expectedGeneration, access) {
      return dockCommand("tab-new", {}, expectedGeneration, access);
    },
    selectTab(tabId, expectedGeneration, access) {
      return dockCommand("tab-select", { tabId }, expectedGeneration, access);
    },
    closeTab(tabId, expectedGeneration, access) {
      return dockCommand("tab-close", { tabId }, expectedGeneration, access);
    },
    setDevTools(open, expectedGeneration, access) {
      const colorScheme = viewerTheme ? viewerTheme.dark ? "dark" : "light" : null;
      return dockCommand("devtools", { open, colorScheme }, expectedGeneration, access);
    },
    setViewport({ mode, width, height, mobile }, expectedGeneration, access) {
      return enqueue(async () => {
        requireDockAccess(access);
        requireGeneration(expectedGeneration);
        const entry = requireSelected();
        touch(entry);
        await entry.runtime.configureViewport({ mode, source: "viewer", width, height, mobile });
      });
    },
    answerDialog(accept, promptText, expectedGeneration, access) {
      requireDockAccess(access);
      requireGeneration(expectedGeneration);
      const entry = requireSelected();
      touch(entry);
      return entry.runtime.answerDialog(accept, promptText);
    },
    setViewerTheme(theme) {
      viewerTheme = theme;
    },
    setDevicePixelRatio(ratio) {
      return enqueue(async () => {
        if (ratio === devicePixelRatio) return;
        const measuredWithoutRatio = devicePixelRatio === null;
        devicePixelRatio = ratio;
        if (!measuredWithoutRatio || !surfaceViewport) return;
        surfaceSize = { ...cssSize(surfaceViewport, ratio), scale: ratio };
        const entry = selected();
        if (entry) await entry.runtime.surfaceResize(surfaceSize);
      });
    },
    setNativeSelectCompatibility(enabled, expectedGeneration, access) {
      return enqueue(async () => {
        requireDockAccess(access);
        requireGeneration(expectedGeneration);
        const entry = requireNoDialog(requireSelected());
        touch(entry);
        const previous = entry.runtime.nativeSelectCompatibility === true;
        await entry.runtime.setNativeSelectCompatibility(enabled);
        try {
          requireDockAccess(access);
          requireGeneration(expectedGeneration);
        } catch (error) {
          await entry.runtime.setNativeSelectCompatibility(previous);
          throw error;
        }
      });
    },
    async surfaceFrame({ after, wait: wait2, signal }) {
      const entry = selected();
      if (closed2) return null;
      signal?.throwIfAborted();
      if (!entry) {
        if (wait2 === 0) return null;
        return new Promise((resolve, reject2) => {
          const waiter = { signal, resolve, reject: reject2, timer: null, onAbort: null };
          waiter.onAbort = () => finishSelectionWaiter(
            waiter,
            signal.reason ?? new DOMException("Frame request cancelled", "AbortError")
          );
          waiter.timer = setTimeout(() => finishSelectionWaiter(waiter), wait2);
          waiter.timer.unref?.();
          signal?.addEventListener("abort", waiter.onAbort, { once: true });
          selectionWaiters.add(waiter);
          if (signal?.aborted) waiter.onAbort();
        });
      }
      touch(entry);
      const generation = viewGeneration;
      const current2 = frameState?.scopeId === entry.id ? frameState : null;
      if (current2?.frame && current2.sequence > after) return current2.frame;
      const switchController = new AbortController();
      frameControllers.add(switchController);
      const combinedSignal = signal ? AbortSignal.any([signal, switchController.signal]) : switchController.signal;
      let frame;
      try {
        frame = await entry.runtime.surfaceFrame({
          after: current2?.sourceSequence ?? 0,
          wait: wait2,
          signal: combinedSignal
        });
      } catch (error) {
        if (switchController.signal.aborted) return null;
        throw error;
      } finally {
        frameControllers.delete(switchController);
      }
      if (!frame || selectedScopeId !== entry.id || viewGeneration !== generation) return null;
      const published = frameState?.scopeId === entry.id ? frameState : null;
      if (published && frame.sequence <= published.sourceSequence) return null;
      observeView();
      frameSequence = Math.max(frameSequence + 1, after + 1);
      const wrapped = { ...frame, sequence: frameSequence };
      frameState = {
        scopeId: entry.id,
        sourceSequence: frame.sequence,
        sequence: frameSequence,
        frame: wrapped
      };
      return wrapped;
    },
    surfaceInput(events, { viewer = null, frameSeq = null } = {}) {
      controller = "user";
      if (viewer) controllingViewer = viewer;
      return enqueue(async () => {
        const entry = requireSelected();
        if (shownEarlierView(frameSeq)) throw new Error("The browser view changed before this input arrived");
        touch(entry);
        const { runtime } = entry;
        await runtime.surfaceControl("user");
        return runtime.surfaceInput(events, viewerTheme);
      });
    },
    // What the user types in the dock's own field, for a phone whose keyboard
    // the picture cannot open. It lands where the page's focus is, so only the
    // viewer holding control types; the tap that focused a field took it.
    typeText(events, expectedGeneration, access = {}) {
      return enqueue(async () => {
        if (controller !== "user" || !access.viewer || access.viewer !== controllingViewer) {
          throw new PhraseError("error.tapToType");
        }
        requireDockAccess(access);
        requireGeneration(expectedGeneration);
        const entry = requireSelected();
        touch(entry);
        await entry.runtime.surfaceInput(events, viewerTheme);
      });
    },
    surfaceControl(nextController, viewer = null) {
      return enqueue(() => {
        if (controller === "user" && nextController !== "user") {
          const entry = selected();
          if (entry) entry.handbacks += 1;
        }
        controller = nextController;
        controllingViewer = nextController === "user" ? viewer ?? controllingViewer : null;
        return selected()?.runtime.surfaceControl(nextController);
      });
    },
    surfaceResize(size) {
      return enqueue(() => {
        surfaceViewport = size;
        surfaceSize = { ...cssSize(size, devicePixelRatio ?? 1), scale: devicePixelRatio ?? 1 };
        return requireSelected().runtime.surfaceResize(surfaceSize);
      });
    },
    // The inspector page follows the visible scope. Its calls stay out of the
    // operation queue so polling never waits behind an agent action; a new
    // selection answers CAPTURE_GONE and the page starts a fresh capture.
    inspectorStart() {
      return requireNoDialog(requireInspectable(), new InspectorError("DIALOG_OPEN")).runtime.inspectorStart();
    },
    inspectorEvents(captureId, after) {
      return requireInspectable().runtime.inspector.events(captureId, after);
    },
    inspectorClear(captureId, scope) {
      requireInspectable().runtime.inspector.clear(captureId, scope);
    },
    inspectorStop(captureId) {
      selected()?.runtime.inspector.stop(captureId);
    },
    inspectorEvaluate(captureId, expression) {
      const entry = requireNoDialog(requireInspectable(), new InspectorError("DIALOG_OPEN"));
      if (controller === "agent") throw new InspectorError("AGENT_ACTIVE");
      return entry.runtime.inspector.evaluate(captureId, expression);
    },
    inspectorRequest(captureId, entryId, includeBody) {
      return requireInspectable().runtime.inspector.request(captureId, entryId, includeBody);
    },
    surfaceClipboard() {
      return enqueue(() => {
        const { runtime } = requireSelected();
        return runtime.dialog ? null : runtime.surfaceClipboard();
      });
    },
    close() {
      if (closed2) return operationQueue;
      closed2 = true;
      if (sweepTimer) clearTimer(sweepTimer);
      sweepTimer = null;
      for (const pending of frameControllers) pending.abort();
      for (const waiter of selectionWaiters) finishSelectionWaiter(waiter);
      const closing = Promise.allSettled(Array.from(scopes.values(), (entry) => entry.runtime.close()));
      return enqueue(async () => {
        await closing;
        scopes.clear();
        selectedScopeId = null;
        frameState = null;
      });
    }
  };
};

// src/browser-runtime.js
import crypto6 from "node:crypto";

// src/page-scripts.js
var MAX_TEXT_CHARS = 6e3;
var MAX_ELEMENTS = 120;
var MAX_LABEL_CHARS = 80;
var MAX_OPTION_COUNT = 32;
var HELPERS = `
  var MAX_ELEMENTS = ${MAX_ELEMENTS};
  var MAX_LABEL_CHARS = ${MAX_LABEL_CHARS};
  var MAX_OPTION_COUNT = ${MAX_OPTION_COUNT};
  var visible = function (element) {
    var rect = element.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return false;
    var style = window.getComputedStyle(element);
    return style.visibility !== 'hidden' && style.display !== 'none' && Number(style.opacity) !== 0;
  };
  var label = function (element) {
    var aria = element.getAttribute('aria-label');
    if (aria) return aria.trim();
    var text = (element.innerText || element.textContent || '').replace(/\\s+/g, ' ').trim();
    if (text) return text.slice(0, MAX_LABEL_CHARS);
    var value = element.getAttribute('value');
    if (value) return String(value).slice(0, MAX_LABEL_CHARS);
    var placeholder = element.getAttribute('placeholder');
    return placeholder ? placeholder.trim().slice(0, MAX_LABEL_CHARS) : '';
  };
  var boundedText = function (value) {
    var text = String(value);
    if (text.length <= MAX_LABEL_CHARS) return { value: text, truncated: false };
    var end = MAX_LABEL_CHARS;
    var last = text.charCodeAt(end - 1);
    if (last >= 0xD800 && last <= 0xDBFF) end -= 1;
    return { value: text.slice(0, end), truncated: true };
  };
  // An explicit label attribute is used verbatim; option text is collapsed like the select shows it.
  var selectOptionLabel = function (option) {
    var explicit = option.getAttribute('label');
    if (explicit !== null) return explicit;
    return String(option.textContent || '').replace(/\\s+/g, ' ').trim();
  };
  var isOptionDisabled = function (element) {
    if (element.disabled === true) return true;
    if (typeof element.matches === 'function' && element.matches(':disabled')) return true;
    for (var parent = element.parentElement; parent; parent = parent.parentElement) {
      if (parent.tagName === 'OPTGROUP' && parent.disabled === true) return true;
    }
    return false;
  };
  var unique = function (selector) {
    try { return document.querySelectorAll(selector).length === 1; } catch { return false; }
  };
  var cssPath = function (element) {
    var tag = element.tagName.toLowerCase();
    if (element.id) {
      var byId = '#' + CSS.escape(element.id);
      if (unique(byId)) return byId;
    }
    var attrs = ['data-testid', 'data-test-id', 'data-test', 'name', 'aria-label'];
    for (var a = 0; a < attrs.length; a += 1) {
      var raw = element.getAttribute(attrs[a]);
      if (!raw || String(raw).indexOf('"') !== -1) continue;
      var byAttr = tag + '[' + attrs[a] + '="' + String(raw) + '"]';
      if (unique(byAttr)) return byAttr;
    }
    var parts = [];
    var node = element;
    for (var depth = 0; node && node.nodeType === 1 && depth < 6; depth += 1) {
      var part = node.tagName.toLowerCase();
      var parent = node.parentElement;
      if (!parent) { parts.unshift(part); break; }
      var siblings = Array.prototype.filter.call(parent.children, function (child) {
        return child.tagName === node.tagName;
      });
      if (siblings.length > 1) part += ':nth-of-type(' + (siblings.indexOf(node) + 1) + ')';
      parts.unshift(part);
      node = parent;
    }
    return parts.join(' > ');
  };
  var accessibleName = function (element) {
    var aria = element.getAttribute('aria-label');
    if (aria && aria.trim()) return aria.trim();
    var labelled = element.getAttribute('aria-labelledby');
    if (labelled) {
      var source = document.getElementById(labelled.split(/\\s+/)[0]);
      if (source && (source.innerText || '').trim()) return source.innerText.trim();
    }
    var named = element.getAttribute('title') || element.getAttribute('alt');
    if (named && named.trim()) return named.trim();
    var text = (element.innerText || element.textContent || '').replace(/\\s+/g, ' ').trim();
    return text || String(element.getAttribute('value') || '').trim();
  };
  var findByText = function (needle) {
    var wanted = String(needle).replace(/\\s+/g, ' ').trim().toLowerCase();
    var nodes = document.querySelectorAll('a, button, [role="button"], [role="link"], input[type="submit"], input[type="button"], summary, label');
    var partial = null;
    for (var i = 0; i < nodes.length; i += 1) {
      var element = nodes[i];
      if (!visible(element)) continue;
      var text = label(element).toLowerCase();
      if (text === wanted) return element;
      if (!partial && text.indexOf(wanted) !== -1) partial = element;
    }
    return partial;
  };
`;
var wrapPageScript = (body) => `(() => {
${HELPERS}
${body}
})()`;
var buildSnapshotScript = ({ selector } = {}) => wrapPageScript(`
  var scopeSelector = ${JSON.stringify(selector ?? "")};
  var root = document;
  if (scopeSelector) {
    try { root = document.querySelector(scopeSelector); }
    catch { return { ok: false, error: 'Invalid selector: ' + scopeSelector }; }
    if (!root) return { ok: false, error: 'No element matches ' + scopeSelector };
  }
  var interactive = root.querySelectorAll('a[href], button, input, select, textarea, [role="button"], [role="link"], [role="tab"], [contenteditable="true"]');
  var elements = [];
  var visibleTotal = 0;
  for (var i = 0; i < interactive.length; i += 1) {
    var element = interactive[i];
    if (!visible(element)) continue;
    visibleTotal += 1;
    if (elements.length >= MAX_ELEMENTS) continue;
    var rect = element.getBoundingClientRect();
    var entry = {
      selector: cssPath(element), tag: element.tagName.toLowerCase(),
      bounds: { x: Math.round(rect.x), y: Math.round(rect.y), width: Math.round(rect.width), height: Math.round(rect.height) }
    };
    if (rect.bottom > 0 && rect.top < window.innerHeight) entry.inViewport = true;
    var type = element.getAttribute('type'); if (type) entry.type = type;
    var role = element.getAttribute('role'); if (role) entry.role = role;
    var text = label(element); if (text) entry.label = text;
    if (element.disabled === true) entry.disabled = true;
    if (element.tagName === 'SELECT') {
      entry.multiple = element.multiple === true;
      entry.options = [];
      for (var o = 0; o < element.options.length && o < MAX_OPTION_COUNT; o += 1) {
        var option = element.options[o];
        var optionLabel = boundedText(selectOptionLabel(option));
        var optionValue = boundedText(option.value);
        if (optionLabel.truncated || optionValue.truncated) entry.optionsTruncated = true;
        entry.options.push({
          label: optionLabel.value, value: optionValue.value,
          selected: option.selected === true, disabled: isOptionDisabled(option)
        });
      }
      if (element.options.length > MAX_OPTION_COUNT) entry.optionsTruncated = true;
    }
    if (!accessibleName(element)) entry.missingAccessibleName = true;
    elements.push(entry);
  }
  var textRoot = root === document ? document.body : root;
  var raw = textRoot ? (textRoot.innerText || textRoot.textContent || '') : '';
  var text = raw.replace(/\\n{3,}/g, '\\n\\n').trim();
  var result = {
    ok: true, url: String(location.href), title: String(document.title || ''),
    scope: scopeSelector || 'document', scrollY: Math.round(window.scrollY),
    maxScrollY: Math.max(0, Math.round(document.documentElement.scrollHeight - window.innerHeight)),
    text: text.slice(0, ${MAX_TEXT_CHARS}), elements: elements
  };
  if (text.length > ${MAX_TEXT_CHARS}) { result.textTruncated = true; result.textTotalChars = text.length; }
  if (visibleTotal > elements.length) { result.elementsTruncated = true; result.interactiveElementsOnPage = visibleTotal; }
  return result;
`);
var buildClickScript = ({ selector, text: text2 }) => wrapPageScript(`
  var selector = ${JSON.stringify(selector ?? "")};
  var labelText = ${JSON.stringify(text2 ?? "")};
  var target = null;
  if (selector) {
    try { target = document.querySelector(selector); }
    catch { return { ok: false, error: 'Invalid selector: ' + selector }; }
    if (!target) return { ok: false, error: 'No element matches ' + selector };
  } else {
    target = findByText(labelText);
    if (!target) return { ok: false, error: 'No clickable element has the label ' + labelText };
  }
  if (target.disabled === true) return { ok: false, error: 'Element is disabled' };
  if (target instanceof HTMLSelectElement) return { ok: false, error: 'Use browser.select to choose an option of a native select' };
  target.scrollIntoView({ block: 'center', inline: 'center' });
  // The service clicks with real input where the element shows, so it waits
  // for the element to stop moving. A hidden tab paints no frames; the timer
  // stands in for them.
  var nextFrame = function () {
    return new Promise(function (resolve) { requestAnimationFrame(function () { resolve(); }); setTimeout(resolve, 50); });
  };
  var box = function () { var r = target.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].join(); };
  return (async function () {
    var previous = box();
    for (var attempt = 0; ; attempt += 1) {
      await nextFrame();
      var current = box();
      if (current === previous) break;
      if (attempt === 9) return { ok: false, error: 'The element is still moving' };
      previous = current;
    }
    var rect = target.getBoundingClientRect();
    var left = Math.max(rect.left, 0), right = Math.min(rect.right, innerWidth);
    var top = Math.max(rect.top, 0), bottom = Math.min(rect.bottom, innerHeight);
    if (right <= left || bottom <= top || getComputedStyle(target).visibility === 'hidden') {
      return { ok: false, error: 'The element is not visible' };
    }
    var x = (left + right) / 2, y = (top + bottom) / 2;
    var hit = document.elementFromPoint(x, y);
    var hitLabel = hit && hit.closest('label');
    if (!hit || !(hit === target || target.contains(hit) || (hitLabel && hitLabel.control === target))) {
      var cover = hit ? cssPath(hit) + (label(hit) ? ' ("' + label(hit) + '")' : '') : 'something outside the page';
      return { ok: false, error: 'The element is covered by ' + cover + '. Close or move what covers it, then click again.' };
    }
    return { ok: true, x: x, y: y, clicked: cssPath(target), label: label(target), url: String(location.href) };
  })();
`);
var buildTypeScript = ({ selector, value, submit }) => wrapPageScript(`
  var selector = ${JSON.stringify(selector)};
  var value = ${JSON.stringify(value)};
  var target = null;
  try { target = document.querySelector(selector); }
  catch { return { ok: false, error: 'Invalid selector: ' + selector }; }
  if (!target) return { ok: false, error: 'No element matches ' + selector };
  var editable = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable;
  if (!editable) return { ok: false, error: selector + ' is not a text field' };
  if (target.disabled === true || target.readOnly === true) return { ok: false, error: 'Field is not editable' };
  target.scrollIntoView({ block: 'center' }); target.focus();
  if (target.isContentEditable) target.textContent = value;
  else {
    var prototype = target.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    var setter = Object.getOwnPropertyDescriptor(prototype, 'value');
    if (setter && setter.set) setter.set.call(target, value); else target.value = value;
  }
  target.dispatchEvent(new Event('input', { bubbles: true }));
  target.dispatchEvent(new Event('change', { bubbles: true }));
  if (${submit ? "true" : "false"}) {
    var event = { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true };
    target.dispatchEvent(new KeyboardEvent('keydown', event));
    target.dispatchEvent(new KeyboardEvent('keyup', event));
    if (target.form && typeof target.form.requestSubmit === 'function') target.form.requestSubmit();
  }
  return { ok: true, selector: cssPath(target), url: String(location.href) };
`);
var buildSelectScript = ({ selector, label, value }) => {
  const byLabel = typeof label === "string";
  const criterion = byLabel === (typeof value === "string") ? "" : byLabel ? "label" : "value";
  return wrapPageScript(`
  var selector = ${JSON.stringify(selector ?? "")};
  var criterion = ${JSON.stringify(criterion)};
  var wanted = ${JSON.stringify(byLabel ? label : value ?? "")};
  if (!criterion) return { ok: false, error: 'browser.select requires exactly one of label or value' };
  var target = null;
  try { target = document.querySelector(selector); }
  catch { return { ok: false, error: 'Invalid selector: ' + selector }; }
  if (!target) return { ok: false, error: 'No element matches ' + selector };
  if (!(target instanceof HTMLSelectElement)) return { ok: false, error: selector + ' is not a native HTML select' };
  if (isOptionDisabled(target)) return { ok: false, error: 'The select ' + selector + ' is disabled' };
  if (target.multiple) return { ok: false, error: 'Multiple selects are not supported for browser.select' };
  var matches = [];
  for (var i = 0; i < target.options.length; i += 1) {
    var option = target.options[i];
    if ((criterion === 'label' ? selectOptionLabel(option) : String(option.value)) === wanted) matches.push(option);
  }
  if (matches.length === 0) return { ok: false, error: 'No option in ' + selector + ' has the exact ' + criterion + ' ' + wanted };
  if (matches.length > 1) return { ok: false, error: 'More than one option in ' + selector + ' has the exact ' + criterion + ' ' + wanted };
  var match = matches[0];
  if (isOptionDisabled(match)) return { ok: false, error: 'The matching option in ' + selector + ' is disabled' };
  target.scrollIntoView({ block: 'center' });
  for (var j = 0; j < target.options.length; j += 1) target.options[j].selected = target.options[j] === match;
  if (target.selectedOptions.length !== 1 || target.selectedOptions[0] !== match || target.value !== match.value) {
    return { ok: false, error: 'The option in ' + selector + ' could not be selected' };
  }
  target.dispatchEvent(new Event('input', { bubbles: true }));
  target.dispatchEvent(new Event('change', { bubbles: true }));
  return { ok: true, selector: cssPath(target), label: selectOptionLabel(match), value: String(target.value), url: String(location.href) };
`);
};

// src/page-scripts-more.js
var INSPECTED_STYLE_PROPERTIES = [
  "color",
  "background-color",
  "background-image",
  "opacity",
  "font-family",
  "font-size",
  "font-weight",
  "line-height",
  "letter-spacing",
  "text-align",
  "border-radius",
  "border-width",
  "border-style",
  "border-color",
  "box-shadow",
  "display",
  "position",
  "width",
  "height",
  "padding",
  "margin",
  "gap",
  "flex-direction",
  "justify-content",
  "align-items",
  "z-index",
  "overflow",
  "visibility"
];
var buildScrollScript = ({ selector, direction }) => wrapPageScript(`
  var selector = ${JSON.stringify(selector ?? "")};
  var direction = ${JSON.stringify(direction ?? "")};
  var settle = function (extra) {
    return new Promise(function (resolve) {
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        var maximum = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        var current = Math.round(window.scrollY);
        resolve(Object.assign({
          ok: true, scrollY: current, maxScrollY: Math.round(maximum),
          atTop: current <= 1, atBottom: current >= maximum - 1
        }, extra));
      }); });
    });
  };
  if (selector) {
    var target = null;
    try { target = document.querySelector(selector); }
    catch { return { ok: false, error: 'Invalid selector: ' + selector }; }
    if (!target) return { ok: false, error: 'No element matches ' + selector };
    target.scrollIntoView({ block: 'center', behavior: 'instant' });
    return settle({ scrolledTo: cssPath(target) });
  }
  var page = Math.round(window.innerHeight * 0.85);
  var bottom = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  if (direction === 'down') window.scrollTo({ top: window.scrollY + page, behavior: 'instant' });
  else if (direction === 'up') window.scrollTo({ top: window.scrollY - page, behavior: 'instant' });
  else if (direction === 'top') window.scrollTo({ top: 0, behavior: 'instant' });
  else if (direction === 'bottom') window.scrollTo({ top: bottom, behavior: 'instant' });
  else return { ok: false, error: 'Unknown scroll direction: ' + direction };
  return settle({ direction: direction });
`);
var buildQuietScript = ({ quietMs, maxMs }) => wrapPageScript(`
  var quietMs = ${JSON.stringify(quietMs)};
  var maxMs = ${JSON.stringify(maxMs)};
  return new Promise(function (resolve) {
    var startedAt = performance.now();
    var lastChange = startedAt;
    var bump = function () { lastChange = performance.now(); };
    var mutations = new MutationObserver(bump);
    mutations.observe(document, { subtree: true, childList: true, characterData: true });
    var resources = null;
    try {
      resources = new PerformanceObserver(bump);
      resources.observe({ type: 'resource' });
    } catch { resources = null; }
    var animating = function () {
      try {
        if (typeof document.getAnimations !== 'function') return false;
        var list = document.getAnimations();
        for (var i = 0; i < list.length; i += 1) {
          var animation = list[i];
          if (animation.playState !== 'running' && !animation.pending) continue;
          if (animation.timeline && animation.timeline !== document.timeline) continue;
          var timing = animation.effect && animation.effect.getTiming ? animation.effect.getTiming() : null;
          if (timing && timing.iterations === Infinity) continue;
          return true;
        }
      } catch { return false; }
      return false;
    };
    var check = function () {
      var now = performance.now();
      if (animating()) lastChange = now;
      var quiet = now - lastChange >= quietMs;
      if (quiet || now - startedAt >= maxMs) {
        mutations.disconnect();
        if (resources) resources.disconnect();
        resolve({ ok: true, quiet: quiet });
        return;
      }
      setTimeout(check, Math.max(16, Math.min(quietMs - (now - lastChange), maxMs - (now - startedAt))));
    };
    setTimeout(check, quietMs);
  });
`);
var buildInspectScript = ({ selector }) => wrapPageScript(`
  var selector = ${JSON.stringify(selector)};
  var target = null;
  try { target = document.querySelector(selector); }
  catch { return { ok: false, error: 'Invalid selector: ' + selector }; }
  if (!target) return { ok: false, error: 'No element matches ' + selector };
  var computed = window.getComputedStyle(target);
  var styles = {};
  var properties = ${JSON.stringify(INSPECTED_STYLE_PROPERTIES)};
  for (var i = 0; i < properties.length; i += 1) {
    var value = computed.getPropertyValue(properties[i]);
    if (value) styles[properties[i]] = String(value).trim();
  }
  var rect = target.getBoundingClientRect();
  return {
    ok: true, selector: cssPath(target), tag: target.tagName.toLowerCase(), label: label(target),
    bounds: { x: Math.round(rect.x), y: Math.round(rect.y), width: Math.round(rect.width), height: Math.round(rect.height) },
    inViewport: rect.bottom > 0 && rect.top < window.innerHeight, styles: styles
  };
`);

// src/browser-actions.js
var OPEN_SETTLE_MS = 3e4;
var QUIET_MS = 500;
var OPEN_QUIET_MAX_MS = 5e3;
var CAPTURE_QUIET_MAX_MS = 3e3;
var withAbort = async (signal, operation) => {
  signal?.throwIfAborted();
  if (!signal) return operation;
  let rejectAbort;
  const aborted = new Promise((resolve, reject2) => {
    rejectAbort = reject2;
  });
  const onAbort = () => rejectAbort(signal.reason ?? new DOMException("Action cancelled", "AbortError"));
  signal.addEventListener("abort", onAbort, { once: true });
  try {
    return await Promise.race([operation, aborted]);
  } finally {
    signal.removeEventListener("abort", onAbort);
  }
};
var evaluate = async (page, expression, signal) => {
  const response = await withAbort(signal, page.cdp.sendSession(page.sessionId, "Runtime.evaluate", {
    expression,
    returnByValue: true,
    awaitPromise: true
  }));
  if (response.exceptionDetails) {
    throw new Error(response.exceptionDetails.exception?.description || response.exceptionDetails.text || "Page script failed");
  }
  return response.result?.value ?? null;
};
var runPageScript = async (page, expression, signal) => {
  const result = await evaluate(page, expression, signal);
  if (!result || typeof result !== "object") throw new Error("The page returned no result");
  if (result.ok !== true) throw new Error(typeof result.error === "string" ? result.error : "Browser action failed");
  const { ok: _ok, ...data } = result;
  return data;
};
var clickAt = async (page, x, y, signal) => {
  for (const [type, buttons] of [["mouseMoved", 0], ["mousePressed", 1], ["mouseReleased", 0]]) {
    await withAbort(signal, page.cdp.sendSession(page.sessionId, "Input.dispatchMouseEvent", {
      type,
      x,
      y,
      button: type === "mouseMoved" ? "none" : "left",
      buttons,
      clickCount: 1
    }));
  }
};
var readPageInfo = async (page, signal) => {
  const value = await evaluate(page, '({ url: String(location.href), title: String(document.title || "") })', signal);
  return {
    url: typeof value?.url === "string" ? value.url : "",
    title: typeof value?.title === "string" ? value.title : ""
  };
};
var waitForLoad = (page, timeoutMs, signal) => new Promise((resolve, reject2) => {
  let unsubscribe = null;
  const cleanup = () => {
    clearTimeout(timer);
    unsubscribe?.();
    signal?.removeEventListener("abort", onAbort);
  };
  const finish = (settled) => {
    cleanup();
    resolve(settled);
  };
  const onAbort = () => {
    cleanup();
    reject2(signal.reason ?? new DOMException("Action cancelled", "AbortError"));
  };
  const timer = setTimeout(() => finish(false), timeoutMs);
  timer.unref?.();
  unsubscribe = page.cdp.onEvent((event) => {
    if (event.sessionId === page.sessionId && event.method === "Page.loadEventFired") finish(true);
  });
  signal?.addEventListener("abort", onAbort, { once: true });
});
var startLoadWait = (page, timeoutMs, signal) => {
  const controller = new AbortController();
  const combined = signal ? AbortSignal.any([signal, controller.signal]) : controller.signal;
  const promise = waitForLoad(page, timeoutMs, combined);
  return {
    promise,
    async cancel() {
      controller.abort(new DOMException("Navigation cancelled", "AbortError"));
      await promise.catch(() => {
      });
    }
  };
};
var waitForQuiet = async (page, maxMs, signal) => {
  try {
    const result = await evaluate(page, buildQuietScript({ quietMs: QUIET_MS, maxMs }), signal);
    return result?.quiet === true;
  } catch (error) {
    if (signal?.aborted) throw error;
    return false;
  }
};
var navigateHistory = async (page, goingBack, signal) => {
  const history = await withAbort(signal, page.cdp.sendSession(page.sessionId, "Page.getNavigationHistory"));
  const currentIndex = typeof history.currentIndex === "number" ? history.currentIndex : -1;
  const nextIndex = goingBack ? currentIndex - 1 : currentIndex + 1;
  const entry = Array.isArray(history.entries) ? history.entries[nextIndex] : null;
  if (!entry) throw new Error(goingBack ? "There is nothing to go back to" : "There is nothing to go forward to");
  const load = startLoadWait(page, 8e3, signal);
  try {
    await withAbort(signal, page.cdp.sendSession(page.sessionId, "Page.navigateToHistoryEntry", { entryId: entry.id }));
  } catch (error) {
    await load.cancel();
    throw error;
  }
  const state = await evaluate(page, '({ url: String(location.href), complete: document.readyState === "complete" })', signal);
  if (state?.complete === true && state.url === entry.url) await load.cancel();
  else await load.promise;
  return readPageInfo(page, signal);
};
var createBrowserActions = (runtime) => async (action, parameters, signal) => {
  if (action === "browser.open") {
    const url = new URL(parameters.url);
    if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("Open an absolute http(s) URL");
    const page2 = await runtime.agentOpenPage(parameters.tabId);
    if (parameters.viewport) await runtime.applyAgentViewport(parameters.viewport);
    runtime.clearConsoleProblems(page2.targetId);
    const load = startLoadWait(page2, OPEN_SETTLE_MS, signal);
    let navigation;
    try {
      navigation = await withAbort(signal, page2.cdp.sendSession(page2.sessionId, "Page.navigate", { url: url.href }));
      if (navigation.errorText) throw new Error(`Navigation failed: ${navigation.errorText}`);
    } catch (error) {
      await load.cancel();
      throw error;
    }
    const settled = await load.promise && await waitForQuiet(page2, OPEN_QUIET_MAX_MS, signal);
    const info = await readPageInfo(page2, signal);
    const signIn = runtime.consoleProblems(page2.targetId).filter((problem) => problem.source === "http-auth");
    return {
      ...info,
      opened: true,
      settled,
      viewport: viewportSummary(runtime.viewport),
      tabId: page2.targetId,
      ...signIn.length > 0 ? { consoleProblems: signIn } : {}
    };
  }
  if (action === "browser.close") return { closed: true, tabId: await runtime.agentCloseTab(parameters.tabId) };
  const page = await runtime.agentPage(parameters.tabId);
  if (action === "browser.snapshot") {
    const data = await runPageScript(page, buildSnapshotScript(parameters), signal);
    const problems = runtime.consoleProblems(page.targetId);
    return {
      ...data,
      viewport: viewportSummary(runtime.viewport),
      ...problems.length > 0 ? { consoleProblems: problems } : {},
      tabs: runtime.tabs.map(({ id, title, url, active }) => ({ id, title, url, active }))
    };
  }
  if (action === "browser.click") {
    const { x, y, ...data } = await runPageScript(page, buildClickScript(parameters), signal);
    await clickAt(page, x, y, signal);
    return data;
  }
  if (action === "browser.type") return runPageScript(page, buildTypeScript(parameters), signal);
  if (action === "browser.select") return runPageScript(page, buildSelectScript(parameters), signal);
  if (action === "browser.scroll") return runPageScript(page, buildScrollScript(parameters), signal);
  if (action === "browser.inspect") return runPageScript(page, buildInspectScript(parameters), signal);
  if (action === "browser.back") return navigateHistory(page, true, signal);
  if (action === "browser.forward") return navigateHistory(page, false, signal);
  if (action === "browser.resize") {
    await runtime.applyAgentViewport(parameters.viewport);
    return { viewport: viewportSummary(runtime.viewport) };
  }
  if (action === "browser.capture") {
    await withAbort(signal, page.cdp.sendSession(page.sessionId, "Page.enable"));
    await waitForQuiet(page, CAPTURE_QUIET_MAX_MS, signal);
    const metrics = await withAbort(signal, page.cdp.sendSession(page.sessionId, "Page.getLayoutMetrics"));
    const visible = metrics.cssVisualViewport;
    const clip2 = runtime.scale > 1 && visible ? { x: visible.pageX, y: visible.pageY, width: visible.clientWidth, height: visible.clientHeight, scale: (visible.scale ?? 1) / runtime.scale } : void 0;
    const capture = await withAbort(signal, page.cdp.sendSession(page.sessionId, "Page.captureScreenshot", { format: "png", ...clip2 ? { clip: clip2 } : {} }));
    const info = await readPageInfo(page, signal);
    const viewport = metrics.cssLayoutViewport ?? metrics.layoutViewport;
    return {
      base64: typeof capture.data === "string" ? capture.data : "",
      mime: "image/png",
      width: Math.round(viewport?.clientWidth ?? runtime.viewport?.width ?? 0),
      height: Math.round(viewport?.clientHeight ?? runtime.viewport?.height ?? 0),
      ...info,
      viewport: viewportSummary(runtime.viewport)
    };
  }
  throw new Error(`Unsupported browser action: ${action}`);
};

// node_modules/ws/wrapper.mjs
var import_stream = __toESM(require_stream(), 1);
var import_receiver = __toESM(require_receiver(), 1);
var import_sender = __toESM(require_sender(), 1);
var import_websocket = __toESM(require_websocket(), 1);
var import_websocket_server = __toESM(require_websocket_server(), 1);

// src/cdp-client.js
var commandError = (method, reason) => new Error(`CDP command ${method} failed: ${reason}`);
var connectCdp = async (webSocketDebuggerUrl, {
  commandTimeoutMs = 3e4,
  handshakeTimeoutMs = 1e4
} = {}) => {
  const socket = new import_websocket.default(webSocketDebuggerUrl, {
    maxPayload: 256 * 1024 * 1024,
    perMessageDeflate: false,
    handshakeTimeout: handshakeTimeoutMs
  });
  const pending = /* @__PURE__ */ new Map();
  const listeners = /* @__PURE__ */ new Set();
  const closeListeners = /* @__PURE__ */ new Set();
  let nextId = 1;
  let open = false;
  const rejectPending = (reason) => {
    for (const entry of pending.values()) {
      clearTimeout(entry.timeout);
      entry.reject(commandError(entry.method, reason));
    }
    pending.clear();
  };
  const disconnect = (reason) => {
    if (!open && pending.size === 0) return;
    open = false;
    rejectPending(reason);
    for (const listener of closeListeners) {
      try {
        listener(reason);
      } catch {
      }
    }
  };
  const sendCommand = (method, params = {}, sessionId) => {
    if (!open || socket.readyState !== import_websocket.default.OPEN) {
      return Promise.reject(commandError(method, "connection is closed"));
    }
    const id = nextId++;
    return new Promise((resolve, reject2) => {
      const timeout = setTimeout(() => {
        pending.delete(id);
        reject2(commandError(method, `timed out after ${commandTimeoutMs}ms`));
      }, commandTimeoutMs);
      timeout.unref?.();
      pending.set(id, { method, sessionId, resolve, reject: reject2, timeout });
      try {
        socket.send(JSON.stringify({ id, method, params, ...sessionId ? { sessionId } : {} }));
      } catch (error) {
        clearTimeout(timeout);
        pending.delete(id);
        reject2(commandError(method, error instanceof Error ? error.message : String(error)));
      }
    });
  };
  socket.on("message", (raw) => {
    let message;
    try {
      message = JSON.parse(raw.toString("utf8"));
    } catch {
      return;
    }
    if (!message || typeof message !== "object") return;
    if (Number.isInteger(message.id)) {
      const entry = pending.get(message.id);
      if (!entry || entry.sessionId !== message.sessionId) return;
      pending.delete(message.id);
      clearTimeout(entry.timeout);
      if (message.error) entry.reject(commandError(entry.method, message.error.message || "protocol error"));
      else entry.resolve(message.result ?? {});
      return;
    }
    if (typeof message.method !== "string") return;
    for (const listener of listeners) {
      try {
        listener({ method: message.method, params: message.params ?? {}, sessionId: message.sessionId });
      } catch {
      }
    }
  });
  socket.on("close", () => disconnect("connection closed"));
  socket.on("error", (error) => disconnect(error instanceof Error ? error.message : "connection error"));
  await new Promise((resolve, reject2) => {
    const handshakeTimer = setTimeout(() => {
      cleanup();
      try {
        socket.terminate();
      } catch {
      }
      reject2(new Error(`WebSocket opening handshake timed out after ${handshakeTimeoutMs}ms`));
    }, handshakeTimeoutMs);
    handshakeTimer.unref?.();
    const cleanup = () => {
      clearTimeout(handshakeTimer);
      socket.off("open", onOpen);
      socket.off("error", onError);
      socket.off("close", onClose);
    };
    const onOpen = () => {
      cleanup();
      open = true;
      resolve();
    };
    const onError = (error) => {
      cleanup();
      reject2(error instanceof Error ? error : new Error(String(error)));
    };
    const onClose = () => {
      cleanup();
      reject2(new Error("CDP connection closed before opening"));
    };
    socket.once("open", onOpen);
    socket.once("error", onError);
    socket.once("close", onClose);
  });
  return {
    send: (method, params = {}) => sendCommand(method, params),
    sendSession: (sessionId, method, params = {}) => sendCommand(method, params, sessionId),
    async attach(targetId) {
      const result = await sendCommand("Target.attachToTarget", { targetId, flatten: true });
      if (typeof result.sessionId !== "string") throw new Error("Chrome returned no target session id");
      return result.sessionId;
    },
    onEvent(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    onClose(listener) {
      closeListeners.add(listener);
      return () => closeListeners.delete(listener);
    },
    close() {
      if (!open) return;
      disconnect("connection closed by client");
      try {
        socket.terminate();
      } catch {
      }
    },
    get isOpen() {
      return open && socket.readyState === import_websocket.default.OPEN;
    }
  };
};

// src/chrome-process.js
import { execFile, spawn } from "node:child_process";
import crypto3 from "node:crypto";
import fs2 from "node:fs";
import os from "node:os";
import path2 from "node:path";
import { promisify } from "node:util";
var MINIMUM_CHROME_MAJOR_VERSION = 109;
var SANDBOX_FAILURE = /No usable sandbox|Running as root without --no-sandbox|Failed to move to new namespace/;
var SYSTEM_NAMES = ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser"];
var USER_AGENT_PLATFORMS = Object.freeze({
  darwin: "Macintosh; Intel Mac OS X 10_15_7",
  linux: "X11; Linux x86_64",
  win32: "Windows NT 10.0; Win64; x64"
});
var VERSION_RESOURCE_KEY = Buffer.from("VS_VERSION_INFO\0", "utf16le");
var FIXED_FILE_INFO_SIGNATURE = 4277077181;
var executable = (candidate) => {
  try {
    fs2.accessSync(candidate, process.platform === "win32" ? fs2.constants.F_OK : fs2.constants.X_OK);
    return true;
  } catch {
    return false;
  }
};
var systemCandidates = () => {
  if (process.platform === "darwin") {
    return ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"];
  }
  if (process.platform === "win32") {
    const roots = [process.env.PROGRAMFILES, process.env["PROGRAMFILES(X86)"], process.env.LOCALAPPDATA].filter(Boolean);
    return roots.map((root) => path2.join(root, "Google", "Chrome", "Application", "chrome.exe"));
  }
  const entries = String(process.env.PATH || "").split(path2.delimiter).filter(Boolean);
  return [...entries, "/usr/bin", "/usr/sbin", "/usr/local/bin", "/snap/bin"].flatMap((entry) => SYSTEM_NAMES.map((name) => path2.join(entry, name)));
};
var resolveChromePath = (configuredPath) => {
  if (configuredPath) {
    if (executable(configuredPath)) return configuredPath;
    throw new Error(`config.chromePath is not an executable Chrome or Chromium binary: ${configuredPath}`);
  }
  const discovered = systemCandidates().find(executable);
  if (discovered) return discovered;
  throw new Error("Chrome or Chromium was not found. Set chromePath in config.json.");
};
var parseEndpoint = (contents) => {
  const [portLine, socketPath] = contents.split(/\r?\n/);
  const port = Number.parseInt(portLine?.trim() || "", 10);
  const suffix = socketPath?.trim() || "";
  if (!Number.isInteger(port) || !suffix.startsWith("/devtools/browser/")) return null;
  return `ws://127.0.0.1:${port}${suffix}`;
};
var wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
var windowsChromeMajor = (image) => {
  for (let key = image.indexOf(VERSION_RESOURCE_KEY); key >= 0; key = image.indexOf(VERSION_RESOURCE_KEY, key + 1)) {
    const fixed = key + 34;
    if (fixed + 12 <= image.length && image.readUInt32LE(fixed) === FIXED_FILE_INFO_SIGNATURE) {
      return image.readUInt16LE(fixed + 10);
    }
  }
  return null;
};
var chromeMajorVersion = async (binary) => {
  if (process.platform === "win32") return windowsChromeMajor(await fs2.promises.readFile(binary));
  const { stdout } = await promisify(execFile)(binary, ["--version"], { timeout: 5e3 });
  return Number.parseInt(stdout.match(/(\d+)\.\d+\.\d+\.\d+/)?.[1] ?? "", 10);
};
var userAgentString = (platform, major) => `Mozilla/5.0 (${platform}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${major}.0.0.0 Safari/537.36`;
var userAgentArgs = async (binary) => {
  const platform = USER_AGENT_PLATFORMS[process.platform];
  if (!platform) return [];
  try {
    const major = await chromeMajorVersion(binary);
    if (!(major >= MINIMUM_CHROME_MAJOR_VERSION)) return [];
    return [`--user-agent=${userAgentString(platform, major)}`];
  } catch {
    return [];
  }
};
var CLIENT_HINT_PLATFORMS = Object.freeze({ darwin: "macOS", linux: "Linux", win32: "Windows" });
var CLIENT_HINT_ARCHITECTURES = Object.freeze({
  arm64: { architecture: "arm", bitness: "64" },
  ia32: { architecture: "x86", bitness: "32" },
  x64: { architecture: "x86", bitness: "64" }
});
var userAgentOverride = ({ product, branded = false, platform = process.platform, arch = process.arch }) => {
  const userAgentPlatform = USER_AGENT_PLATFORMS[platform];
  const hintPlatform = CLIENT_HINT_PLATFORMS[platform];
  const fullVersion = String(product ?? "").match(/\/(\d+(?:\.\d+){3})$/)?.[1];
  if (!userAgentPlatform || !hintPlatform || !fullVersion) return null;
  const major = fullVersion.split(".")[0];
  if (!(Number(major) >= MINIMUM_CHROME_MAJOR_VERSION)) return null;
  const names = ["Chromium", ...branded ? ["Google Chrome"] : []];
  const { architecture = "", bitness = "" } = CLIENT_HINT_ARCHITECTURES[arch] ?? {};
  return {
    userAgent: userAgentString(userAgentPlatform, major),
    userAgentMetadata: {
      brands: [{ brand: "Not-A.Brand", version: "99" }, ...names.map((brand) => ({ brand, version: major }))],
      fullVersionList: [
        { brand: "Not-A.Brand", version: "99.0.0.0" },
        ...names.map((brand) => ({ brand, version: fullVersion }))
      ],
      fullVersion,
      platform: hintPlatform,
      platformVersion: "",
      architecture,
      bitness,
      model: "",
      mobile: false,
      wow64: false
    }
  };
};
var isBrandedChrome = (binary) => /google[\\/ -]?chrome/i.test(binary);
var ignoresExtensionFlags = (versionText) => Number(/^Google Chrome (\d+)\./.exec(String(versionText).trim())?.[1]) >= 137;
var warnedAboutBrandedChrome = false;
var warnIfExtensionsIgnored = async (binary, log) => {
  if (warnedAboutBrandedChrome || process.platform === "win32") return;
  try {
    const { stdout } = await promisify(execFile)(binary, ["--version"], { timeout: 5e3 });
    if (!ignoresExtensionFlags(stdout)) return;
    warnedAboutBrandedChrome = true;
    log(`${stdout.trim()} ignores extensions loaded from config.extensions; set chromePath to a Chromium or Chrome for Testing build to use them.`);
  } catch {
  }
};
var keyBytes = (key) => Buffer.from(key.startsWith("-----BEGIN") ? /^-----BEGIN[\s\S]*?KEY-----([\s\S]*)-----END/.exec(key)?.[1] ?? "" : key, "base64");
var extensionId = (folder, manifest) => {
  const source = typeof manifest.key === "string" ? keyBytes(manifest.key) : process.platform === "win32" ? Buffer.from(folder.replace(/^[a-z]:/, (drive) => drive.toUpperCase()), "utf16le") : Buffer.from(folder);
  const hex = crypto3.createHash("sha256").update(source).digest("hex").slice(0, 32);
  return [...hex].map((digit) => String.fromCharCode(97 + Number.parseInt(digit, 16))).join("");
};
var readExtension = (entry) => {
  if (typeof entry !== "string" || !path2.isAbsolute(entry)) return { problem: "it is not an absolute path" };
  let folder;
  try {
    folder = fs2.realpathSync(entry);
    if (!fs2.statSync(folder).isDirectory()) return { problem: "it is not a folder" };
  } catch {
    return { problem: "it does not exist" };
  }
  if (folder.includes(",")) return { problem: "Chrome cannot load a path that contains a comma" };
  let manifest;
  try {
    manifest = JSON.parse(fs2.readFileSync(path2.join(folder, "manifest.json"), "utf8"));
  } catch (error) {
    if (error?.code === "ENOENT") return { problem: "it has no manifest.json" };
  }
  if (manifest === null || typeof manifest !== "object" || Array.isArray(manifest)) return { folder, id: null };
  return { folder, id: extensionId(folder, manifest) };
};
var extensionSetup = (entries, log = console.error) => {
  const extensions = entries.flatMap((entry) => {
    const { problem, ...extension } = readExtension(entry);
    const name = typeof entry === "string" && entry ? entry : JSON.stringify(entry);
    if (problem) {
      log(`Skipping extension ${name} from config.extensions: ${problem}.`);
      return [];
    }
    if (!extension.id) log(`Loading extension ${name} from config.extensions without allowing it in chat pages: the service cannot read its manifest.json as a JSON object.`);
    return [extension];
  });
  if (extensions.length === 0) return { args: [], preferences: null };
  const folders = extensions.map(({ folder }) => folder).join(",");
  const ids = extensions.flatMap(({ id }) => id ? [id] : []);
  return {
    args: [`--disable-extensions-except=${folders}`, `--load-extension=${folders}`],
    preferences: { extensions: { settings: Object.fromEntries(ids.map((id) => [id, { incognito: true }])) } }
  };
};
var probeVersion = async (endpoint) => {
  const cdp = await connectCdp(endpoint, { commandTimeoutMs: 5e3 });
  try {
    const version = await cdp.send("Browser.getVersion");
    const match2 = `${version.product ?? ""} ${version.userAgent ?? ""}`.match(/(?:Chrome|Chromium)\/(\d+)/i);
    if (!match2) throw new Error("Chrome returned no recognizable major version");
    const major = Number.parseInt(match2[1], 10);
    if (major < MINIMUM_CHROME_MAJOR_VERSION) {
      throw new Error(`Chrome ${MINIMUM_CHROME_MAJOR_VERSION}+ is required, but Chrome ${major} was found`);
    }
    return { ...version, major };
  } finally {
    cdp.close();
  }
};
var PROFILE_PREFIX = "openchamber-server-browser-";
var removeAbandonedProfiles = async ({ platform = process.platform, root = os.tmpdir(), files = fs2.promises, now = Date.now(), minAgeMs = 6e4 } = {}) => {
  if (platform !== "win32") return [];
  const removed = [];
  let entries;
  try {
    entries = await files.readdir(root, { withFileTypes: true });
  } catch {
    return removed;
  }
  for (const entry of entries) {
    if (!entry.isDirectory() || !entry.name.startsWith(PROFILE_PREFIX)) continue;
    const directory = path2.join(root, entry.name);
    try {
      const { birthtimeMs } = await files.stat(directory);
      if (now - birthtimeMs < minAgeMs) continue;
      await files.rm(path2.join(directory, "lockfile"), { force: true });
      await files.rm(directory, { recursive: true, force: true });
      removed.push(directory);
    } catch {
    }
  }
  return removed;
};
var createChromeProcess = ({ chromePath = null, extensions = [], noSandbox = false, startupTimeoutMs = 15e3 } = {}) => {
  let launchPromise = null;
  let child = null;
  let profileDir = null;
  let result = null;
  let closed2 = false;
  const exitListeners = /* @__PURE__ */ new Set();
  const removeProfile = async () => {
    if (!profileDir) return;
    const directory = profileDir;
    profileDir = null;
    await fs2.promises.rm(directory, { recursive: true, force: true });
  };
  const killChild = () => {
    if (!child || child.exitCode !== null || child.signalCode !== null) return;
    if (process.platform !== "win32" && Number.isInteger(child.pid)) {
      try {
        process.kill(-child.pid, "SIGKILL");
      } catch {
      }
    }
    try {
      child.kill("SIGKILL");
    } catch {
    }
  };
  const waitForExit = (processToWait) => {
    if (!processToWait || processToWait.exitCode !== null || processToWait.signalCode !== null) return Promise.resolve();
    return new Promise((resolve) => processToWait.once("exit", resolve));
  };
  const launch = async () => {
    const binary = resolveChromePath(chromePath);
    profileDir = await fs2.promises.mkdtemp(path2.join(os.tmpdir(), PROFILE_PREFIX));
    await fs2.promises.chmod(profileDir, 448);
    const userAgent = await userAgentArgs(binary);
    const extension = extensionSetup(extensions);
    if (extension.preferences) {
      await fs2.promises.mkdir(path2.join(profileDir, "Default"));
      await fs2.promises.writeFile(path2.join(profileDir, "Default", "Preferences"), JSON.stringify(extension.preferences));
      await warnIfExtensionsIgnored(binary, console.error);
    }
    if (closed2) throw new Error("Chrome launch was cancelled");
    child = spawn(binary, [
      "--headless=new",
      // Headless mode sets navigator.webdriver, which Google sign-in also refuses.
      "--disable-blink-features=AutomationControlled",
      ...userAgent,
      "--webrtc-ip-handling-policy=disable_non_proxied_udp",
      "--remote-debugging-port=0",
      "--remote-debugging-address=127.0.0.1",
      `--user-data-dir=${profileDir}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-background-networking",
      "--disable-component-update",
      "--disable-sync",
      "--password-store=basic",
      ...noSandbox ? ["--no-sandbox"] : [],
      ...extension.args,
      "about:blank"
    ], {
      env: { ...process.env },
      stdio: ["ignore", "ignore", "pipe"],
      detached: process.platform !== "win32",
      windowsHide: true
    });
    let stderr = "";
    let sandboxFailed = false;
    child.stderr.on("data", (chunk) => {
      if (result) return;
      stderr = `${stderr}${chunk}`.slice(-4096);
      sandboxFailed ||= SANDBOX_FAILURE.test(stderr);
    });
    child.stderr.unref();
    const stderrClosed = new Promise((resolve) => child.stderr.once("close", resolve));
    let exitError = null;
    child.once("error", (error) => {
      exitError = new Error(`Chrome failed to spawn: ${error.message}`);
    });
    child.once("exit", (code, signal) => {
      if (closed2) return;
      if (!result) exitError = new Error(`Chrome exited during startup (code ${code ?? "null"}, signal ${signal ?? "none"})`);
      else for (const listener of exitListeners) listener({ code, signal });
    });
    const deadline = Date.now() + startupTimeoutMs;
    const activePortPath = path2.join(profileDir, "DevToolsActivePort");
    let endpoint = null;
    while (!endpoint && Date.now() < deadline) {
      if (closed2) throw new Error("Chrome launch was cancelled");
      if (exitError) {
        await Promise.race([stderrClosed, wait(500)]);
        throw sandboxFailed ? new PhraseError("error.chromeSandbox") : exitError;
      }
      try {
        endpoint = parseEndpoint(await fs2.promises.readFile(activePortPath, "utf8"));
      } catch {
      }
      if (!endpoint) await wait(40);
    }
    if (!endpoint) throw new Error("Timed out waiting for Chrome DevTools readiness");
    const version = await probeVersion(endpoint);
    if (closed2) throw new Error("Chrome launch was cancelled");
    const override = userAgent.length ? userAgentOverride({ product: version.product, branded: isBrandedChrome(binary) }) : null;
    result = { endpoint, version, userAgentOverride: override, process: child, profileDir };
    return result;
  };
  return {
    ensure() {
      if (closed2) return Promise.reject(new Error("Chrome process manager is closed"));
      if (result) return Promise.resolve(result);
      if (!launchPromise) {
        launchPromise = launch().catch(async (error) => {
          killChild();
          await removeProfile();
          throw error;
        });
      }
      return launchPromise;
    },
    async close() {
      if (closed2) return;
      closed2 = true;
      const processToWait = child;
      const exited = waitForExit(processToWait);
      killChild();
      await launchPromise?.catch(() => {
      });
      await exited;
      await removeProfile();
      child = null;
      result = null;
    },
    onExit(listener) {
      exitListeners.add(listener);
      return () => exitListeners.delete(listener);
    },
    get process() {
      return child;
    },
    get profileDir() {
      return profileDir;
    }
  };
};

// src/context-menu.js
import crypto4 from "node:crypto";
var MENU_WORLD = "openchamber-menu";
var MENU_BINDING = "openchamberMenu";
var THEME_PROPERTIES = Object.freeze({
  elevated: "--menu-background",
  elevatedForeground: "--menu-foreground",
  border: "--menu-border",
  hover: "--menu-hover",
  muted: "--menu-muted",
  font: "--menu-font",
  radius: "--menu-radius"
});
var readMenuTheme = (value) => {
  if (!value || typeof value !== "object" || value.mode !== "light" && value.mode !== "dark") return null;
  const properties = {};
  for (const [token, property] of Object.entries(THEME_PROPERTIES)) {
    const declared = value[token];
    if (typeof declared === "string" && declared.length <= 200 && !/[;{}<>\\]/.test(declared)) properties[property] = declared;
  }
  return { dark: value.mode === "dark", properties };
};
function observeContextMenu() {
  const state = globalThis.__openchamberMenu ??= {};
  state.dispose?.();
  state.event = null;
  const listener = (event) => {
    if (!state.event && event.isTrusted && event.button === 2) state.event = event;
  };
  addEventListener("contextmenu", listener, true);
  const timer = setTimeout(() => state.dispose?.(), 5e3);
  state.dispose = () => {
    removeEventListener("contextmenu", listener, true);
    clearTimeout(timer);
    state.dispose = null;
  };
}
function settleContextMenu() {
  const state = globalThis.__openchamberMenu;
  const event = state?.event;
  state?.dispose?.();
  if (state) state.event = null;
  return event ? { handled: event.defaultPrevented, x: event.clientX, y: event.clientY } : null;
}
function openContextMenu({ x, y, token, binding, theme, items }) {
  const state = globalThis.__openchamberMenu ??= {};
  state.close?.();
  const report = globalThis[binding];
  const host = document.createElement("openchamber-menu");
  host.setAttribute("style", "all: initial; position: fixed; inset: 0; z-index: 2147483647; display: block;");
  for (const [property, value] of Object.entries(theme.properties)) host.style.setProperty(property, value);
  const root = host.attachShadow({ mode: "closed" });
  const style = document.createElement("style");
  style.textContent = [
    `:host { color-scheme: ${theme.dark ? "dark" : "light"}; }`,
    ".menu { position: fixed; box-sizing: border-box; min-width: 180px; padding: 4px; border: 1px solid var(--menu-border, #8886); border-radius: var(--menu-radius, 8px); background: var(--menu-background, Canvas); color: var(--menu-foreground, CanvasText); font: 13px var(--menu-font, system-ui, sans-serif); box-shadow: 0 8px 24px #0004; }",
    "button { display: flex; box-sizing: border-box; width: 100%; height: 28px; align-items: center; justify-content: space-between; gap: 24px; padding: 0 10px; border: 0; border-radius: 4px; background: transparent; color: inherit; font: inherit; text-align: left; }",
    "button:hover:not(:disabled) { background: var(--menu-hover, #8883); }",
    "button:disabled, span { color: var(--menu-muted, GrayText); }",
    "hr { margin: 4px 2px; border: 0; border-top: 1px solid var(--menu-border, #8886); }",
    ".backdrop { position: fixed; inset: 0; }"
  ].join("\n");
  const menu = document.createElement("div");
  menu.className = "menu";
  menu.setAttribute("role", "menu");
  for (const item of items) {
    if (item.separator) {
      menu.append(document.createElement("hr"));
      continue;
    }
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("role", "menuitem");
    button.dataset.action = item.action;
    button.disabled = item.disabled === true;
    button.append(item.label);
    if (item.hint) {
      const hint = document.createElement("span");
      hint.textContent = item.hint;
      button.append(hint);
    }
    menu.append(button);
  }
  const backdrop = document.createElement("div");
  backdrop.className = "backdrop";
  root.append(style, backdrop, menu);
  const choose = (action) => {
    state.close?.();
    report(JSON.stringify({ token, action }));
  };
  for (const type of ["pointerdown", "pointerup", "mousedown", "mouseup", "click", "auxclick", "dblclick", "wheel"]) {
    root.addEventListener(type, (event) => {
      event.stopPropagation();
      if (type === "mousedown") event.preventDefault();
    });
  }
  root.addEventListener("click", (event) => {
    if (!event.isTrusted) return;
    const item = event.target.closest("button[data-action]");
    if (item?.disabled) return;
    choose(item ? item.dataset.action : "dismiss");
  });
  root.addEventListener("contextmenu", (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (event.isTrusted) choose("dismiss");
  });
  document.documentElement.append(host);
  try {
    host.popover = "manual";
    host.showPopover();
  } catch {
  }
  const bounds = menu.getBoundingClientRect();
  menu.style.left = `${Math.max(4, Math.min(x, innerWidth - bounds.width - 4))}px`;
  menu.style.top = `${Math.max(4, Math.min(y, innerHeight - bounds.height - 4))}px`;
  state.close = () => {
    host.remove();
    state.close = null;
  };
}
function closeContextMenu() {
  globalThis.__openchamberMenu?.close?.();
}
var call = (page, contextId, fn, argument) => page.cdp.sendSession(page.sessionId, "Runtime.callFunctionOn", {
  functionDeclaration: fn.toString(),
  executionContextId: contextId,
  arguments: argument === void 0 ? [] : [{ value: argument }],
  returnByValue: true
});
var DEFAULT_THEME = Object.freeze({ dark: false, properties: {} });
var createContextMenu = ({ navigationState, readSelection, onAction }) => {
  let observing = null;
  let open = null;
  const close = async () => {
    const current2 = open;
    open = null;
    if (current2) await call(current2.page, current2.contextId, closeContextMenu).catch(() => {
    });
  };
  return {
    get isOpen() {
      return open !== null;
    },
    close,
    // The document went away, and its menu with it.
    forget(sessionId) {
      if (open?.page.sessionId === sessionId) open = null;
      if (observing?.page.sessionId === sessionId) observing = null;
    },
    async observe(page) {
      await close();
      const selection = await readSelection().catch(() => "");
      const world = await page.cdp.sendSession(page.sessionId, "Page.createIsolatedWorld", {
        frameId: page.targetId,
        worldName: MENU_WORLD
      });
      observing = { page, contextId: world.executionContextId, selection };
      await call(page, observing.contextId, observeContextMenu);
    },
    async settle(page, theme) {
      const current2 = observing;
      observing = null;
      if (!current2 || current2.page.sessionId !== page.sessionId) return;
      const result = (await call(page, current2.contextId, settleContextMenu)).result?.value;
      if (!result || result.handled) return;
      const { canGoBack, canGoForward } = navigationState();
      const token = crypto4.randomUUID();
      await call(page, current2.contextId, openContextMenu, {
        x: result.x,
        y: result.y,
        token,
        binding: MENU_BINDING,
        theme: theme ?? DEFAULT_THEME,
        // In the language of the viewer that last reported its theme.
        items: [
          { action: "back", label: t("nav.back", {}, theme?.locale), disabled: !canGoBack },
          { action: "forward", label: t("nav.forward", {}, theme?.locale), disabled: !canGoForward },
          { action: "reload", label: t("nav.reload", {}, theme?.locale) },
          { separator: true },
          { action: "copy", label: t("menu.copy", {}, theme?.locale) },
          { action: "paste", label: t("menu.paste", {}, theme?.locale), hint: "Ctrl/Cmd+V", disabled: true }
        ]
      });
      open = { page, contextId: current2.contextId, token, selection: current2.selection };
    },
    handleBinding(sessionId, params) {
      if (!open || open.page.sessionId !== sessionId || params.executionContextId !== open.contextId) return;
      let choice;
      try {
        choice = JSON.parse(params.payload);
      } catch {
        return;
      }
      if (choice?.token !== open.token) return;
      const { selection } = open;
      open = null;
      if (typeof choice.action === "string") onAction(choice.action, selection);
    }
  };
};

// src/devtools.js
import crypto5 from "node:crypto";

// src/devtools-policy.js
var PAGE_DOMAINS = /* @__PURE__ */ new Set([
  "Accessibility",
  "Animation",
  "Audits",
  "Autofill",
  "BackgroundService",
  "BluetoothEmulation",
  "CSS",
  "CacheStorage",
  "Console",
  "DOM",
  "DOMDebugger",
  "DOMSnapshot",
  "DOMStorage",
  "Debugger",
  "DeviceOrientation",
  "Emulation",
  "EventBreakpoints",
  "FedCm",
  "Fetch",
  "FileSystem",
  "HeadlessExperimental",
  "HeapProfiler",
  "IndexedDB",
  "Input",
  "Inspector",
  "LayerTree",
  "Log",
  "Media",
  "Network",
  "Overlay",
  "Page",
  "Performance",
  "PerformanceTimeline",
  "Preload",
  "Profiler",
  "Runtime",
  "Schema",
  "Security",
  "ServiceWorker",
  "Storage",
  "WebAudio",
  "WebAuthn"
]);
var BLOCKED_PAGE_METHODS = /* @__PURE__ */ new Set([
  "Page.setDownloadBehavior",
  // Both hand the page files from the server's disk.
  "DOM.setFileInputFiles",
  "Input.dispatchDragEvent",
  // The dock owns the page's size; DevTools' device mode would replace it.
  "Emulation.setDeviceMetricsOverride",
  "Emulation.clearDeviceMetricsOverride"
]);
var TARGET_METHODS = /* @__PURE__ */ new Set([
  "Target.setAutoAttach",
  "Target.autoAttachRelated",
  "Target.getTargetInfo",
  "Target.attachToTarget",
  "Target.detachFromTarget"
]);
var TRACING_METHODS = /* @__PURE__ */ new Set(["Tracing.start", "Tracing.end", "Tracing.getCategories"]);
var CONTEXT_BOUND_METHODS = /* @__PURE__ */ new Set([
  "Storage.clearCookies",
  "Storage.getCookies",
  "Storage.setCookies"
]);
var MAX_PENDING_STREAM_REQUESTS = 1024;
var reject = () => ({ ok: false });
var deny = (message) => {
  const response = { id: message.id, error: { code: -32e3, message: "Command is not available for this page" } };
  if (message.sessionId) response.sessionId = message.sessionId;
  return { ok: false, response };
};
var isObject = (value) => value?.constructor === Object;
var isIdentity = (value) => value?.constructor === String && value.length > 0 && value.length <= 256;
var parseMessage = (raw) => {
  if (raw?.constructor !== String) return null;
  try {
    const value = JSON.parse(raw);
    return isObject(value) ? value : null;
  } catch {
    return null;
  }
};
var safeNavigation = (params) => {
  if (!isObject(params) || params.url?.constructor !== String) return false;
  if (params.url === "about:blank") return true;
  try {
    const url = new URL(params.url);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};
var createDevToolsPolicy = ({ browserContextId, targetId }) => {
  const sessions = /* @__PURE__ */ new Map();
  const targets = /* @__PURE__ */ new Set([targetId]);
  const ioHandles = /* @__PURE__ */ new Map();
  const pendingNetworkStreams = /* @__PURE__ */ new Map();
  let pendingNetworkStreamCount = 0;
  const rememberNetworkStream = (message) => {
    const sessionId = message.sessionId ?? null;
    const requests = pendingNetworkStreams.get(sessionId) ?? /* @__PURE__ */ new Set();
    if (requests.has(message.id)) return true;
    if (pendingNetworkStreamCount >= MAX_PENDING_STREAM_REQUESTS) return false;
    requests.add(message.id);
    pendingNetworkStreams.set(sessionId, requests);
    pendingNetworkStreamCount += 1;
    return true;
  };
  const registerNetworkStream = (message) => {
    const sessionId = message.sessionId ?? null;
    const requests = pendingNetworkStreams.get(sessionId);
    if (!requests?.delete(message.id)) return;
    pendingNetworkStreamCount -= 1;
    if (requests.size === 0) pendingNetworkStreams.delete(sessionId);
    const resource = message.result?.resource;
    if (isObject(resource) && resource.success === true && isIdentity(resource.stream)) {
      ioHandles.set(resource.stream, sessionId);
    }
  };
  const clearSessionResources = (sessionId) => {
    pendingNetworkStreamCount -= pendingNetworkStreams.get(sessionId)?.size ?? 0;
    pendingNetworkStreams.delete(sessionId);
    for (const [handle, ownerSessionId] of ioHandles) {
      if (ownerSessionId === sessionId) ioHandles.delete(handle);
    }
  };
  const contextAllowed = (params) => !isObject(params) || params.browserContextId === void 0 || params.browserContextId === browserContextId;
  const targetCommandAllowed = (message) => {
    if (!TARGET_METHODS.has(message.method)) return false;
    const params = isObject(message.params) ? message.params : {};
    if (message.method === "Target.setAutoAttach") {
      return (params.autoAttach === true || params.autoAttach === false) && (params.autoAttach === false || params.flatten === true) && (params.waitForDebuggerOnStart === void 0 || params.waitForDebuggerOnStart === true || params.waitForDebuggerOnStart === false);
    }
    if (message.method === "Target.autoAttachRelated") {
      return targets.has(params.targetId) && (params.waitForDebuggerOnStart === true || params.waitForDebuggerOnStart === false);
    }
    if (message.method === "Target.getTargetInfo") {
      return params.targetId === void 0 || targets.has(params.targetId);
    }
    if (message.method === "Target.attachToTarget") {
      return isIdentity(params.targetId) && targets.has(params.targetId) && params.flatten === true;
    }
    return isIdentity(params.sessionId) && sessions.has(params.sessionId);
  };
  const ioCommandAllowed = (message) => {
    const params = isObject(message.params) ? message.params : {};
    return (message.method === "IO.read" || message.method === "IO.close") && isIdentity(params.handle) && ioHandles.has(params.handle);
  };
  const command = (raw) => {
    const message = parseMessage(raw);
    if (!message || !Number.isSafeInteger(message.id) || message.id < 0 || message.method?.constructor !== String || message.method.length > 160 || message.params !== void 0 && !isObject(message.params)) return reject();
    if (message.sessionId !== void 0 && (!isIdentity(message.sessionId) || !sessions.has(message.sessionId))) return reject();
    if (!contextAllowed(message.params)) return reject();
    if (CONTEXT_BOUND_METHODS.has(message.method)) {
      message.params = { ...message.params ?? {}, browserContextId };
    }
    const domain = message.method.split(".", 1)[0];
    if (domain === "Browser") {
      return message.method === "Browser.getVersion" ? { ok: true, message } : deny(message);
    }
    if (domain === "Target") return targetCommandAllowed(message) ? { ok: true, message } : deny(message);
    if (domain === "Tracing") return TRACING_METHODS.has(message.method) ? { ok: true, message } : deny(message);
    if (domain === "IO") {
      if (!ioCommandAllowed(message)) return reject();
      if (message.method === "IO.close") ioHandles.delete(message.params.handle);
      return { ok: true, message };
    }
    if (!PAGE_DOMAINS.has(domain) || BLOCKED_PAGE_METHODS.has(message.method)) return deny(message);
    if (message.method === "Page.navigate" && !safeNavigation(message.params)) return reject();
    if (message.method === "Network.loadNetworkResource" && !rememberNetworkStream(message)) return deny(message);
    return { ok: true, message };
  };
  const event = (raw) => {
    const message = parseMessage(raw);
    if (!message) return reject();
    if (message.sessionId !== void 0 && !sessions.has(message.sessionId)) return reject();
    if (message.method === void 0) {
      if (!Number.isSafeInteger(message.id) || message.id < 0) return reject();
      registerNetworkStream(message);
      return { ok: true, message };
    }
    if (message.method?.constructor !== String) return reject();
    if (message.method === "Target.attachedToTarget") {
      const params = message.params;
      const info = params?.targetInfo;
      if (!isIdentity(params?.sessionId) || !isIdentity(info?.targetId)) return reject();
      const related = info.browserContextId === browserContextId || targets.has(info.openerId);
      if (!related) return reject();
      sessions.set(params.sessionId, info.targetId);
      targets.add(info.targetId);
    } else if (message.method === "Target.detachedFromTarget") {
      const detachedSessionId = message.params?.sessionId;
      const childTarget = sessions.get(detachedSessionId);
      sessions.delete(detachedSessionId);
      clearSessionResources(detachedSessionId);
      if (childTarget) targets.delete(childTarget);
    } else if (message.method === "Tracing.tracingComplete") {
      const handle = message.params?.stream;
      if (isIdentity(handle)) ioHandles.set(handle, null);
    }
    return { ok: true, message };
  };
  return { command, event };
};

// src/devtools.js
var FRONTEND_ORIGIN = "devtools://devtools";
var MAX_MESSAGE_BYTES = 64 * 1024 * 1024;
var MAX_BUFFERED_BYTES = 64 * 1024 * 1024;
var MAX_QUEUED_COMMANDS = 1024;
var COPY_BINDING = "openchamberDevtoolsCopy";
var FRONTEND_SCRIPT = `(() => {
  const setUp = () => {
    if (globalThis.openchamberDevtoolsReady) return;
    globalThis.openchamberDevtoolsReady = true;
    void Promise.all([import('./ui/legacy/legacy.js'), import('./core/host/host.js')]).then(([legacy, host]) => {
      legacy.ContextMenu.ContextMenu.useSoftMenu = true;
      const frontendHost = host.InspectorFrontendHost.InspectorFrontendHostInstance;
      const copyText = frontendHost.copyText.bind(frontendHost);
      frontendHost.copyText = (text) => {
        if (text !== null && text !== undefined) globalThis.${COPY_BINDING}(String(text));
        copyText(text);
      };
    });
  };
  if (document.readyState === 'complete') setUp();
  else addEventListener('load', setUp, { once: true });
})()`;
var pageSocketUrl = (browserEndpoint, targetId) => {
  const url = new URL(browserEndpoint);
  url.pathname = `/devtools/page/${encodeURIComponent(targetId)}`;
  return url.href;
};
var createDevTools = ({ cdp, endpoint, proxyAddress, scopeContextId, onCopy }) => {
  let relayStart = null;
  let relay = null;
  let contextStart = null;
  let contextId = null;
  let session = null;
  let creation = Promise.resolve();
  const frontendViewport = (size) => ({ width: size.width, height: size.height, mobile: false, deviceScaleFactor: size.deviceScaleFactor });
  const stopCopies = cdp.onEvent((event) => {
    if (event.method === "Runtime.bindingCalled" && event.params.name === COPY_BINDING && session?.page && event.sessionId === session.page.sessionId) onCopy(String(event.params.payload ?? ""));
  });
  const connect = (client, request) => {
    const current2 = session;
    if (!current2 || request.url !== `/devtools/${current2.token}`) {
      client.terminate();
      return;
    }
    current2.link?.close();
    const policy = createDevToolsPolicy({ browserContextId: scopeContextId, targetId: current2.targetId });
    const upstream = new import_websocket.default(pageSocketUrl(endpoint, current2.targetId), { maxPayload: MAX_MESSAGE_BYTES, perMessageDeflate: false });
    const queued = [];
    const link = {
      close() {
        client.terminate();
        upstream.terminate();
      }
    };
    current2.link = link;
    const send = (socket, text2) => {
      if (socket.readyState !== import_websocket.default.OPEN) return;
      if (socket.bufferedAmount > MAX_BUFFERED_BYTES) link.close();
      else socket.send(text2);
    };
    client.on("message", (data, isBinary) => {
      const result = isBinary ? { ok: false } : policy.command(data.toString("utf8"));
      if (result.ok) {
        const text2 = JSON.stringify(result.message);
        if (upstream.readyState !== import_websocket.default.CONNECTING) send(upstream, text2);
        else if (queued.push(text2) > MAX_QUEUED_COMMANDS) link.close();
      } else if (result.response) {
        send(client, JSON.stringify(result.response));
      } else {
        link.close();
      }
    });
    upstream.on("open", () => {
      for (const text2 of queued.splice(0)) send(upstream, text2);
    });
    upstream.on("message", (data, isBinary) => {
      const text2 = isBinary ? null : data.toString("utf8");
      if (text2 !== null && policy.event(text2).ok) send(client, text2);
      else link.close();
    });
    for (const socket of [client, upstream]) {
      socket.on("close", () => link.close());
      socket.on("error", () => link.close());
    }
  };
  const ensureRelay = () => {
    relayStart ??= new Promise((resolve, reject2) => {
      const server = new import_websocket_server.default({
        host: "127.0.0.1",
        port: 0,
        maxPayload: MAX_MESSAGE_BYTES,
        perMessageDeflate: false,
        verifyClient: ({ origin, req }) => origin === FRONTEND_ORIGIN && session !== null && req.url === `/devtools/${session.token}`
      });
      server.on("connection", connect);
      server.once("error", reject2);
      server.once("listening", () => {
        relay = server;
        resolve(server.address().port);
      });
    }).catch((error) => {
      relayStart = null;
      throw error;
    });
    return relayStart;
  };
  const ensureContext = (relayPort) => {
    contextStart ??= cdp.send("Target.createBrowserContext", {
      proxyServer: proxyAddress,
      proxyBypassList: `<-loopback>;127.0.0.1:${relayPort}`
    }).then((context) => {
      if (typeof context.browserContextId !== "string") throw new Error("Chrome returned no browser context id");
      contextId = context.browserContextId;
      return contextId;
    }).catch((error) => {
      contextStart = null;
      throw error;
    });
    return contextStart;
  };
  const close = async () => {
    const current2 = session;
    session = null;
    if (!current2) return;
    current2.link?.close();
    const frontendTargetId = await current2.created?.then((target) => target.targetId, () => null);
    if (frontendTargetId && cdp.isOpen) await cdp.send("Target.closeTarget", { targetId: frontendTargetId }).catch(() => {
    });
  };
  return {
    // The inspected tab, once its DevTools can be shown.
    get targetId() {
      return session?.page ? session.targetId : null;
    },
    get page() {
      return session?.page ?? null;
    },
    async open(targetId, { size, colorScheme = null }) {
      await close();
      const current2 = { targetId, token: crypto5.randomBytes(32).toString("hex"), created: null, frontendTargetId: null, page: null, link: null };
      session = current2;
      const stillOpening = () => {
        if (session !== current2) throw new Error("DevTools closed while opening");
      };
      const port = await ensureRelay();
      stillOpening();
      const browserContextId = await ensureContext(port);
      stillOpening();
      current2.created = cdp.send("Target.createTarget", {
        url: `devtools://devtools/bundled/inspector.html?ws=127.0.0.1:${port}/devtools/${current2.token}`,
        browserContextId,
        // A window of its own keeps the inspected tab painting for DevTools' screencast.
        newWindow: true,
        background: true
      }).then((target) => {
        if (typeof target.targetId !== "string") throw new Error("Chrome returned no DevTools target id");
        current2.frontendTargetId = target.targetId;
        return target;
      });
      creation = current2.created.catch(() => {
      });
      await current2.created;
      stillOpening();
      const sessionId = await cdp.attach(current2.frontendTargetId);
      stillOpening();
      await cdp.sendSession(sessionId, "Runtime.addBinding", { name: COPY_BINDING });
      await cdp.sendSession(sessionId, "Page.addScriptToEvaluateOnNewDocument", { source: FRONTEND_SCRIPT });
      await cdp.sendSession(sessionId, "Runtime.evaluate", { expression: FRONTEND_SCRIPT });
      await applyViewport(cdp, sessionId, frontendViewport(size));
      if (colorScheme) {
        await cdp.sendSession(sessionId, "Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: colorScheme }] });
      }
      stillOpening();
      current2.page = { cdp, sessionId, targetId: current2.frontendTargetId, devtools: true };
      return current2.page;
    },
    close,
    resize(size) {
      return session?.page ? applyViewport(cdp, session.page.sessionId, frontendViewport(size)) : Promise.resolve();
    },
    // Pages the frontend opens, such as a link from the Network panel, would
    // sit in a window nobody sees.
    targetCreated(info) {
      if (info?.type !== "page" || !contextId || info.browserContextId !== contextId) return;
      void creation.then(() => {
        if (info.targetId !== session?.frontendTargetId) return cdp.send("Target.closeTarget", { targetId: info.targetId });
      }).catch(() => {
      });
    },
    // Whether the frontend that was shown went away.
    targetDestroyed(targetId) {
      if (!session || session.frontendTargetId !== targetId) return false;
      session.link?.close();
      session = null;
      return true;
    },
    async dispose() {
      stopCopies();
      await close();
      for (const client of relay?.clients ?? []) client.terminate();
      await new Promise((resolve) => relay ? relay.close(() => resolve()) : resolve());
    }
  };
};

// src/config.js
import fs3 from "node:fs";
import net2 from "node:net";
import path3 from "node:path";
import { fileURLToPath } from "node:url";

// src/policy-proxy.js
import dns from "node:dns";
import http from "node:http";
import net from "node:net";
var ALWAYS_DENIED_V4 = new net.BlockList();
var ALWAYS_DENIED_V6 = new net.BlockList();
var PRIVATE_V4 = new net.BlockList();
var PRIVATE_V6 = new net.BlockList();
for (const [network, prefix] of [
  ["0.0.0.0", 8],
  ["100.64.0.0", 10],
  ["169.254.0.0", 16],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.88.99.0", 24],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4]
]) ALWAYS_DENIED_V4.addSubnet(network, prefix, "ipv4");
for (const [network, prefix] of [
  ["::", 128],
  ["64:ff9b::", 96],
  ["100::", 64],
  ["2001::", 32],
  ["2001:db8::", 32],
  ["2002::", 16],
  ["fc00::", 7],
  ["fe80::", 10],
  ["ff00::", 8],
  ["::ffff:0:0", 96]
]) ALWAYS_DENIED_V6.addSubnet(network, prefix, "ipv6");
for (const [network, prefix] of [
  ["10.0.0.0", 8],
  ["127.0.0.0", 8],
  ["172.16.0.0", 12],
  ["192.168.0.0", 16]
]) PRIVATE_V4.addSubnet(network, prefix, "ipv4");
PRIVATE_V6.addAddress("::1", "ipv6");
var normalizeHost = (host) => String(host || "").replace(/^\[|\]$/g, "").replace(/\.$/, "").toLowerCase();
var familyOf = (address) => net.isIP(address) === 6 ? "ipv6" : "ipv4";
var isPrivateAddress = (address) => familyOf(address) === "ipv6" ? PRIVATE_V6.check(address, "ipv6") : PRIVATE_V4.check(address, "ipv4");
var permanentlyDenied = (address) => {
  const family = familyOf(address);
  if (!net.isIP(address)) return "DNS returned an invalid address";
  const denied = family === "ipv6" ? ALWAYS_DENIED_V6.check(address, family) : ALWAYS_DENIED_V4.check(address, family);
  if (!denied) return null;
  if (family === "ipv6" && address.toLowerCase().startsWith("::ffff:")) {
    return "IPv4-mapped addresses are denied";
  }
  if (family === "ipv4" && address.startsWith("169.254.")) return "IPv4 link-local addresses are denied";
  return "Unspecified, link-local, transition, multicast, CGNAT, or reserved addresses are denied";
};
var grantProtocol = (protocol) => protocol === "ws:" ? "http:" : protocol === "wss:" ? "https:" : protocol;
var LOOPBACK_ADDRESSES = ["127.0.0.1", "::1"];
var hasGrant = (grants, hostname, address, port, protocol) => grants.some((grant) => {
  if (grant.block) {
    return grant.ports.some(([first, last]) => port >= first && port <= last) && grant.block.check(address, familyOf(address));
  }
  const host = normalizeHost(grant.host);
  return grant.port === port && (!grant.protocol || grant.protocol === grantProtocol(protocol)) && (host === hostname || hostname === "localhost" && host === address && LOOPBACK_ADDRESSES.includes(address));
});
var classifyProxyTarget = async (target, { grants = [], devServerGrants: devServerGrants2 = null, lookup = dns.promises.lookup } = {}) => {
  let url;
  try {
    url = target instanceof URL ? new URL(target) : new URL(String(target));
  } catch {
    return { allowed: false, reason: "Invalid proxy target" };
  }
  if (!["http:", "https:", "ws:", "wss:"].includes(url.protocol)) {
    return { allowed: false, reason: "Unsupported proxy target protocol" };
  }
  const hostname = normalizeHost(url.hostname);
  const port = Number(url.port || (url.protocol === "https:" || url.protocol === "wss:" ? 443 : 80));
  if (!hostname || !Number.isInteger(port) || port < 1 || port > 65535) {
    return { allowed: false, reason: "Invalid proxy target authority" };
  }
  if (hostname === "metadata.google.internal") {
    return { allowed: false, reason: "Cloud metadata host is denied" };
  }
  let resolvedGrants = null;
  const grantsFor = async () => {
    resolvedGrants ??= devServerGrants2 ? [...grants, ...await devServerGrants2()] : grants;
    return resolvedGrants;
  };
  let answers;
  if (hostname === "localhost") {
    const granted = await grantsFor();
    const address = LOOPBACK_ADDRESSES.find((candidate) => hasGrant(granted, hostname, candidate, port, url.protocol));
    if (address) answers = [{ address, family: net.isIP(address) }];
  }
  if (!answers && net.isIP(hostname)) {
    answers = [{ address: hostname, family: net.isIP(hostname) }];
  } else if (!answers) {
    try {
      answers = await lookup(hostname, { all: true, verbatim: true });
    } catch {
      return { allowed: false, reason: "DNS resolution failed" };
    }
  }
  if (!Array.isArray(answers) || answers.length === 0) {
    return { allowed: false, reason: "DNS returned no addresses" };
  }
  for (const answer of answers) {
    const address = normalizeHost(answer?.address);
    const reason = permanentlyDenied(address);
    if (reason) return { allowed: false, reason };
    if (isPrivateAddress(address) && !hasGrant(await grantsFor(), hostname, address, port, url.protocol)) {
      return { allowed: false, reason: "Private or loopback address requires an allowed origin", grantable: true };
    }
  }
  const pinned = answers[0];
  return {
    allowed: true,
    address: normalizeHost(pinned.address),
    family: Number(pinned.family) || net.isIP(pinned.address),
    port,
    url
  };
};
var escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);
var originOf2 = (target) => {
  try {
    const { origin } = new URL(target);
    return origin === "null" ? null : origin;
  } catch {
    return null;
  }
};
var isLoopbackOrigin = (origin) => {
  try {
    return /^(?:localhost|127(?:\.\d{1,3}){3}|\[::1\])$/.test(new URL(origin).hostname);
  } catch {
    return false;
  }
};
var deniedPage = (reason, { origin = null, grantable = false, configPath = null, discoverDevServers = false }) => {
  const shownOrigin = origin ? `<code>${escapeHtml(origin)}</code>` : "";
  const configFile = configPath ? `<code>${escapeHtml(configPath)}</code>` : "the extension's <code>config.json</code>";
  const discovery = !isLoopbackOrigin(origin) ? "" : discoverDevServers ? "<p>Development-server discovery is on, but no eligible server is listening on this port. Servers run by OpenChamber itself, OpenCode, or this extension are never granted.</p>" : '<p>To reach local development servers without listing each one, set <code>"discoverDevServers": true</code> instead.</p>';
  const [title, content] = grantable && origin ? [
    `Blocked: ${origin}`,
    `<h1>This private address is blocked</h1>
<p>${shownOrigin} points to the machine running OpenChamber or its local network. Server Browser blocks private and loopback addresses until you allow them, so pages and agents cannot reach those services without permission.</p>
<p>To allow it, add the origin to <code>allowedOrigins</code> in ${configFile} and restart the extension:</p>
<pre>${escapeHtml(`{
  "allowedOrigins": [${JSON.stringify(origin)}]
}`)}</pre>
<p>For several machines or ports, add a private CIDR block and its ports to <code>allowedNetworks</code> instead.</p>
${discovery}
<p class="note"><code>localhost</code> and private addresses resolve on the machine running OpenChamber, not on your device.</p>`
  ] : [
    `Can't open ${origin ?? "this address"}`,
    `<h1>This address can't be opened</h1>
<p>${shownOrigin ? `${shownOrigin}: ` : ""}${escapeHtml(reason)}.</p>`
  ];
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>
:root { color-scheme: light dark; font: 15px/1.55 system-ui, sans-serif; }
body { display: grid; min-height: 100vh; margin: 0; place-items: center; background: Canvas; color: CanvasText; }
main { box-sizing: border-box; width: 100%; max-width: 560px; padding: 32px 24px; }
small { font-size: 12px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; opacity: .55; }
h1 { margin: 6px 0 12px; font-size: 20px; line-height: 1.3; }
p, pre { margin: 0 0 12px; }
code, pre { font: 13px/1.5 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
code { overflow-wrap: anywhere; }
pre { padding: 12px 14px; white-space: pre-wrap; overflow-wrap: anywhere; border-radius: 8px; background: rgba(127, 127, 127, .12); }
.note { font-size: 13px; opacity: .7; }
</style>
</head>
<body><main><small>Server Browser</small>
${content}
</main></body>
</html>
`;
};
var denyHttp = (response, reason, page = {}) => {
  response.writeHead(403, {
    "content-type": "text/html; charset=utf-8",
    "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'",
    "cache-control": "no-store",
    connection: "close"
  });
  response.end(deniedPage(reason, page));
};
var denySocket = (socket, reason, status = "403 Forbidden") => {
  if (socket.destroyed || socket.writableEnded) return;
  socket.end(`HTTP/1.1 ${status}\r
Connection: close\r
Content-Type: text/plain\r
\r
Forbidden: ${reason}
`);
};
var createPolicyProxy = (policy = {}) => {
  const downstreamSockets = /* @__PURE__ */ new Set();
  const upstreamSockets = /* @__PURE__ */ new Set();
  let listening = false;
  let closed2 = false;
  let closePromise = null;
  const track2 = (collection, socket) => {
    collection.add(socket);
    socket.once("close", () => collection.delete(socket));
    return socket;
  };
  const server = http.createServer((request, response) => {
    void (async () => {
      let upstream = null;
      let downstreamClosed = request.aborted || response.destroyed;
      const closeDownstream = () => {
        downstreamClosed = true;
        upstream?.destroy();
      };
      request.once("aborted", closeDownstream);
      response.once("close", closeDownstream);
      const decision = await classifyProxyTarget(request.url, policy);
      await new Promise((resolve) => setImmediate(resolve));
      if (downstreamClosed || response.writableEnded) return;
      if (closed2) return denyHttp(response, "Browser proxy is closed");
      if (!decision.allowed) {
        return denyHttp(response, decision.reason, {
          origin: originOf2(request.url),
          grantable: decision.grantable,
          configPath: policy.configPath,
          discoverDevServers: Boolean(policy.devServerGrants)
        });
      }
      if (decision.url.protocol !== "http:") return denyHttp(response, "Plain proxy requests must use HTTP");
      const headers = { ...request.headers, host: decision.url.host };
      delete headers["proxy-connection"];
      upstream = http.request({
        hostname: decision.address,
        family: decision.family,
        port: decision.port,
        method: request.method,
        path: `${decision.url.pathname}${decision.url.search}`,
        headers,
        agent: false
      }, (upstreamResponse) => {
        response.writeHead(upstreamResponse.statusCode ?? 502, upstreamResponse.headers);
        upstreamResponse.pipe(response);
      });
      upstream.on("socket", (socket) => track2(upstreamSockets, socket));
      upstream.on("error", () => {
        if (!response.headersSent) response.writeHead(502, { connection: "close" });
        response.end();
      });
      request.pipe(upstream);
    })().catch(() => denyHttp(response, "Proxy classification failed"));
  });
  server.on("connection", (socket) => {
    track2(downstreamSockets, socket);
    socket.on("error", () => socket.destroy());
  });
  server.on("connect", (request, client, head) => {
    void (async () => {
      let upstream = null;
      let downstreamClosed = client.destroyed;
      client.once("close", () => {
        downstreamClosed = true;
        upstream?.destroy();
      });
      const decision = await classifyProxyTarget(`https://${request.url}`, policy);
      await new Promise((resolve) => setImmediate(resolve));
      if (downstreamClosed) return;
      if (closed2) return client.destroy();
      if (!decision.allowed) return denySocket(client, decision.reason);
      upstream = track2(upstreamSockets, net.connect({
        host: decision.address,
        family: decision.family,
        port: decision.port
      }));
      upstream.once("close", () => client.destroy());
      upstream.once("connect", () => {
        client.write("HTTP/1.1 200 Connection Established\r\n\r\n");
        if (head.length > 0) upstream.write(head);
        client.pipe(upstream).pipe(client);
      });
      upstream.once("error", () => denySocket(client, "Upstream connection failed", "502 Bad Gateway"));
    })().catch(() => denySocket(client, "Proxy classification failed"));
  });
  server.on("upgrade", (request, client, head) => {
    void (async () => {
      let upstream = null;
      let downstreamClosed = client.destroyed;
      client.once("close", () => {
        downstreamClosed = true;
        upstream?.destroy();
      });
      const decision = await classifyProxyTarget(request.url, policy);
      await new Promise((resolve) => setImmediate(resolve));
      if (downstreamClosed) return;
      if (closed2) return client.destroy();
      if (!decision.allowed) return denySocket(client, decision.reason);
      if (decision.url.protocol !== "ws:") return denySocket(client, "Plain upgrades must use WebSocket");
      upstream = track2(upstreamSockets, net.connect({
        host: decision.address,
        family: decision.family,
        port: decision.port
      }));
      upstream.once("close", () => client.destroy());
      upstream.once("connect", () => {
        const lines = [`${request.method} ${decision.url.pathname}${decision.url.search} HTTP/${request.httpVersion}`];
        for (let index = 0; index < request.rawHeaders.length; index += 2) {
          const name = request.rawHeaders[index];
          const value = name.toLowerCase() === "host" ? decision.url.host : request.rawHeaders[index + 1];
          lines.push(`${name}: ${value}`);
        }
        upstream.write(`${lines.join("\r\n")}\r
\r
`);
        if (head.length > 0) upstream.write(head);
        client.pipe(upstream).pipe(client);
      });
      upstream.once("error", () => denySocket(client, "Upstream connection failed", "502 Bad Gateway"));
    })().catch(() => denySocket(client, "Proxy classification failed"));
  });
  return {
    get address() {
      const value = server.address();
      return value && typeof value === "object" ? `127.0.0.1:${value.port}` : null;
    },
    async listen() {
      if (listening) return this.address;
      if (closed2) throw new Error("Browser proxy is closed");
      await new Promise((resolve, reject2) => {
        server.once("error", reject2);
        server.listen(0, "127.0.0.1", resolve);
      });
      listening = true;
      return this.address;
    },
    close() {
      if (closePromise) return closePromise;
      closed2 = true;
      closePromise = new Promise((resolve) => {
        if (listening) server.close(resolve);
        else resolve();
        for (const socket of downstreamSockets) socket.destroy();
        for (const socket of upstreamSockets) socket.destroy();
        listening = false;
      });
      return closePromise;
    }
  };
};

// src/config.js
var HTTP_PROTOCOLS2 = /* @__PURE__ */ new Set(["http:", "https:"]);
var parseAllowedOrigin = (value, index) => {
  if (typeof value !== "string" || value.trim() !== value || value.length === 0) {
    throw new Error(`config.allowedOrigins[${index}] must be a non-empty origin`);
  }
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`config.allowedOrigins[${index}] is not a valid URL origin`);
  }
  if (!HTTP_PROTOCOLS2.has(url.protocol) || url.username || url.password || url.pathname !== "/" || url.search || url.hash) {
    throw new Error(`config.allowedOrigins[${index}] must be an http(s) origin without credentials, path, query, or hash`);
  }
  return url.origin;
};
var parsePorts = (value, label) => {
  if (!Array.isArray(value) || value.length === 0) throw new Error(`${label}.ports must be a non-empty array`);
  return Object.freeze(value.map((entry, index) => {
    const range = typeof entry === "string" ? /^(\d+)(?:-(\d+))?$/.exec(entry) : null;
    const [first, last] = range ? [Number(range[1]), Number(range[2] ?? range[1])] : [entry, entry];
    if (!Number.isInteger(first) || !Number.isInteger(last) || first < 1 || last > 65535 || first > last) {
      throw new Error(`${label}.ports[${index}] must be a port or a "first-last" range`);
    }
    return Object.freeze([first, last]);
  }));
};
var parseAllowedNetwork = (value, index) => {
  const label = `config.allowedNetworks[${index}]`;
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`${label} must be an object with cidr and ports`);
  }
  const cidr = typeof value.cidr === "string" ? /^([\d.]+)\/(\d+)$/.exec(value.cidr) : null;
  const prefix = Number(cidr?.[2]);
  if (!cidr || !net2.isIPv4(cidr[1]) || prefix < 8 || prefix > 32 || !isPrivateAddress(cidr[1])) {
    throw new Error(`${label}.cidr must be a private or loopback IPv4 block from /8 to /32, such as 192.168.1.0/24`);
  }
  return Object.freeze({ cidr: value.cidr, address: cidr[1], prefix, ports: parsePorts(value.ports, label) });
};
var MAX_IDLE_MINUTES = 24 * 60;
var MAX_SCOPES = 16;
var parseBound = (value, label, max) => {
  if (value === void 0) return null;
  if (!Number.isInteger(value) || value < 1 || value > max) {
    throw new Error(`${label} must be a whole number from 1 to ${max}`);
  }
  return value;
};
var extensionRootFrom = (entryUrl) => path3.resolve(path3.dirname(fileURLToPath(entryUrl)), "..");
var parseConfig = (value) => {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("config.json must contain an object");
  }
  const chromePath = value.chromePath;
  if (chromePath !== void 0 && (typeof chromePath !== "string" || chromePath.trim().length === 0)) {
    throw new Error("config.chromePath must be a non-empty string when provided");
  }
  if (value.allowedOrigins !== void 0 && !Array.isArray(value.allowedOrigins)) {
    throw new Error("config.allowedOrigins must be an array");
  }
  if (value.allowedNetworks !== void 0 && !Array.isArray(value.allowedNetworks)) {
    throw new Error("config.allowedNetworks must be an array");
  }
  if (value.discoverDevServers !== void 0 && typeof value.discoverDevServers !== "boolean") {
    throw new Error("config.discoverDevServers must be true or false");
  }
  if (value.noSandbox !== void 0 && typeof value.noSandbox !== "boolean") {
    throw new Error("config.noSandbox must be true or false");
  }
  if (value.extensions !== void 0 && !Array.isArray(value.extensions)) {
    throw new Error("config.extensions must be an array of extension folder paths");
  }
  const idleMinutes = parseBound(value.idleMinutes, "config.idleMinutes", MAX_IDLE_MINUTES);
  const maxScopes = parseBound(value.maxScopes, "config.maxScopes", MAX_SCOPES);
  const allowedOrigins = (value.allowedOrigins ?? []).map(parseAllowedOrigin);
  if (value.basicAuth !== void 0 && !Array.isArray(value.basicAuth)) {
    throw new Error("config.basicAuth must be an array");
  }
  if (value.basicAuthHandover !== void 0 && typeof value.basicAuthHandover !== "boolean") {
    throw new Error("config.basicAuthHandover must be true or false");
  }
  return Object.freeze({
    basicAuth: Object.freeze((value.basicAuth ?? []).map(parseBasicAuthEntry)),
    basicAuthHandover: value.basicAuthHandover === true,
    chromePath: chromePath?.trim() ?? null,
    allowedOrigins: Object.freeze([...new Set(allowedOrigins)]),
    allowedNetworks: Object.freeze((value.allowedNetworks ?? []).map(parseAllowedNetwork)),
    discoverDevServers: value.discoverDevServers === true,
    noSandbox: value.noSandbox === true,
    extensions: Object.freeze((value.extensions ?? []).map((entry) => typeof entry === "string" ? entry.trim() : entry)),
    idleMinutes,
    maxScopes
  });
};
var loadConfig = ({ entryUrl = import.meta.url, configPath } = {}) => {
  const resolvedPath = configPath ?? path3.join(extensionRootFrom(entryUrl), "config.json");
  let value = {};
  try {
    value = JSON.parse(fs3.readFileSync(resolvedPath, "utf8"));
  } catch (error) {
    if (error instanceof SyntaxError) throw new Error(`Invalid JSON in ${resolvedPath}: ${error.message}`);
    if (error?.code !== "ENOENT") throw error;
  }
  return Object.freeze({ ...parseConfig(value), configPath: resolvedPath });
};
var originGrants = (allowedOrigins) => allowedOrigins.map((origin) => {
  const url = new URL(origin);
  return {
    host: url.hostname,
    port: Number(url.port || (url.protocol === "https:" ? 443 : 80)),
    protocol: url.protocol
  };
});
var networkGrants = (allowedNetworks) => allowedNetworks.map(({ address, prefix, ports }) => {
  const block = new net2.BlockList();
  block.addSubnet(address, prefix, "ipv4");
  return { block, ports };
});

// src/native-select-compatibility.js
var STYLE_TEXT = `
select:not([multiple]):not([size]),
select:not([multiple])[size="1"],
select:not([multiple]):not([size])::picker(select),
select:not([multiple])[size="1"]::picker(select) {
  appearance: base-select !important;
}
`;
var frameIds = (node) => [
  node.frame.id,
  ...(node.childFrames ?? []).flatMap(frameIds)
];
var messageFor = (error) => {
  const detail = error instanceof Error && error.message.trim() ? ` ${error.message}` : "";
  return `Native select compatibility is unavailable on this page.${detail}`;
};
var createNativeSelectCompatibility = ({ ensurePage, reportError }) => {
  const styleSheets = /* @__PURE__ */ new Map();
  let enabled = false;
  let error = "";
  let queue = Promise.resolve();
  const enqueue = (operation) => {
    const pending = queue.catch(() => {
    }).then(operation);
    queue = pending;
    return pending;
  };
  const clearOwnedStyles = async (page) => {
    let failure = null;
    for (const [frameId, styleSheetId] of styleSheets) {
      try {
        await page.cdp.sendSession(page.sessionId, "CSS.setStyleSheetText", { styleSheetId, text: "" });
        styleSheets.delete(frameId);
      } catch (cause) {
        if (/style.?sheet.*not found/i.test(String(cause))) styleSheets.delete(frameId);
        else failure ??= cause;
      }
    }
    if (failure) throw failure;
  };
  const addFrameStyle = async (page, frameId) => {
    if (styleSheets.has(frameId)) return;
    const created = await page.cdp.sendSession(page.sessionId, "CSS.createStyleSheet", { frameId });
    const styleSheetId = created.styleSheetId;
    styleSheets.set(frameId, styleSheetId);
    await page.cdp.sendSession(page.sessionId, "CSS.setStyleSheetText", {
      styleSheetId,
      text: STYLE_TEXT
    });
  };
  const fail = async (page, cause) => {
    enabled = false;
    error = messageFor(cause);
    await clearOwnedStyles(page).catch(() => {
    });
    reportError(error);
    throw new Error(error, { cause });
  };
  const installCurrentFrames = async (page) => {
    const support = await page.cdp.sendSession(page.sessionId, "Runtime.evaluate", {
      expression: `CSS.supports('appearance', 'base-select')`,
      returnByValue: true
    });
    if (support.result?.value !== true) throw new Error("This Chrome version does not support appearance: base-select");
    await page.cdp.sendSession(page.sessionId, "DOM.enable");
    await page.cdp.sendSession(page.sessionId, "CSS.enable");
    const tree = await page.cdp.sendSession(page.sessionId, "Page.getFrameTree");
    if (!tree.frameTree?.frame?.id) throw new Error("Chrome returned no document frame");
    for (const frameId of frameIds(tree.frameTree)) await addFrameStyle(page, frameId);
  };
  return {
    get enabled() {
      return enabled;
    },
    get error() {
      return error;
    },
    setEnabled(nextEnabled) {
      return enqueue(async () => {
        const page = await ensurePage();
        if (!nextEnabled) {
          try {
            await clearOwnedStyles(page);
            enabled = false;
            error = "";
          } catch (cause) {
            await fail(page, cause);
          }
          return;
        }
        enabled = true;
        try {
          await installCurrentFrames(page);
          error = "";
        } catch (cause) {
          await fail(page, cause);
        }
      });
    },
    frameNavigated(frameId) {
      styleSheets.delete(frameId);
      if (!enabled) return;
      void enqueue(async () => {
        if (!enabled) return;
        const page = await ensurePage();
        try {
          await addFrameStyle(page, frameId);
          error = "";
        } catch (cause) {
          await fail(page, cause);
        }
      }).catch(() => {
      });
    },
    frameDetached(frameId) {
      styleSheets.delete(frameId);
    },
    whenIdle() {
      return queue;
    }
  };
};

// src/surface.js
var BUTTON_NAMES = ["left", "middle", "right"];
var MULTI_CLICK_MS = 500;
var MULTI_CLICK_DISTANCE = 4;
var KEY_CODES = Object.freeze({
  Backspace: 8,
  Tab: 9,
  Enter: 13,
  Escape: 27,
  PageUp: 33,
  PageDown: 34,
  End: 35,
  Home: 36,
  ArrowLeft: 37,
  ArrowUp: 38,
  ArrowRight: 39,
  ArrowDown: 40,
  Insert: 45,
  Delete: 46
});
var CODE_KEY_CODES = Object.freeze({
  Space: 32,
  Semicolon: 186,
  Equal: 187,
  Comma: 188,
  Minus: 189,
  Period: 190,
  Slash: 191,
  Backquote: 192,
  BracketLeft: 219,
  Backslash: 220,
  BracketRight: 221,
  Quote: 222,
  IntlBackslash: 226
});
var virtualKeyCode = (key, code) => KEY_CODES[key] ?? (/^[a-z\d]$/i.test(key) ? key.toUpperCase().charCodeAt(0) : /^(Key[A-Z]|Digit\d)$/.test(code) ? code.charCodeAt(code.length - 1) : CODE_KEY_CODES[code] ?? 0);
var modifiersMask = (modifiers) => (modifiers.alt ? 1 : 0) | (modifiers.ctrl ? 2 : 0) | (modifiers.meta ? 4 : 0) | (modifiers.shift ? 8 : 0);
var mouseButton = (button) => BUTTON_NAMES[button] ?? "none";
var heldButton = (buttons) => buttons & 1 ? "left" : buttons & 2 ? "right" : buttons & 4 ? "middle" : "none";
var baseCharacter = (key, code) => code === `Key${key.toUpperCase()}` || code === `Digit${key}`;
var untilDialog = (runtime, dispatched) => new Promise((resolve, reject2) => {
  const stop = runtime.onDialog(() => {
    stop();
    dispatched.catch(() => {
    });
    resolve();
  });
  dispatched.then(resolve, reject2).finally(stop);
});
var dispatchInput = async (page, event, scale, clickCount) => {
  if (event.type === "text") {
    await page.cdp.sendSession(page.sessionId, "Input.insertText", { text: event.text });
    return;
  }
  if (event.type === "pointer") {
    const types = { down: "mousePressed", up: "mouseReleased", move: "mouseMoved" };
    await page.cdp.sendSession(page.sessionId, "Input.dispatchMouseEvent", {
      type: types[event.action],
      x: event.x / scale,
      y: event.y / scale,
      button: event.action === "move" ? heldButton(event.buttons) : mouseButton(event.button),
      buttons: event.buttons,
      clickCount,
      modifiers: modifiersMask(event.modifiers)
    });
    return;
  }
  if (event.type === "wheel") {
    await page.cdp.sendSession(page.sessionId, "Input.dispatchMouseEvent", {
      type: "mouseWheel",
      x: event.x / scale,
      y: event.y / scale,
      deltaX: event.deltaX,
      deltaY: event.deltaY,
      modifiers: modifiersMask(event.modifiers)
    });
    return;
  }
  const { alt, ctrl, meta, shift } = event.modifiers;
  const keyCode = event.keyCode || virtualKeyCode(event.key, event.code);
  const single = [...event.key].length === 1;
  const composed = single && alt && !baseCharacter(event.key, event.code);
  const modifiers = composed && ctrl ? { alt: false, ctrl: false, meta, shift } : event.modifiers;
  const down = event.action === "down";
  const text2 = down && single && !meta && (composed || !alt && !ctrl) ? event.key : down && event.key === "Enter" && !alt && !ctrl && !meta ? "\r" : null;
  const selectAll = down && event.key.toLowerCase() === "a" && (ctrl || meta) && !alt && !shift;
  await page.cdp.sendSession(page.sessionId, "Input.dispatchKeyEvent", {
    type: down ? "keyDown" : "keyUp",
    key: event.key,
    code: event.code,
    modifiers: modifiersMask(modifiers),
    windowsVirtualKeyCode: keyCode,
    nativeVirtualKeyCode: keyCode,
    ...text2 ? { text: text2, unmodifiedText: text2 } : {},
    ...selectAll ? { commands: ["selectAll"] } : {}
  });
};
var clipboardExpression = `(() => {
  let root = document;
  let ownerDocument = document;
  for (let depth = 0; depth < 64; depth += 1) {
    const active = root.activeElement;
    if (active?.tagName === 'IFRAME' || active?.tagName === 'FRAME') {
      const childDocument = active.contentDocument;
      if (!childDocument) return '';
      root = childDocument;
      ownerDocument = childDocument;
      continue;
    }
    if (active?.shadowRoot) {
      root = active.shadowRoot;
      continue;
    }
    let text;
    if (active?.tagName === 'INPUT' || active?.tagName === 'TEXTAREA') {
      if (active.type === 'password' || !Number.isInteger(active.selectionStart)
        || !Number.isInteger(active.selectionEnd)
        || active.selectionEnd - active.selectionStart > ${SURFACE_TEXT_MAX}) return '';
      text = active.value.slice(active.selectionStart, active.selectionEnd);
    } else {
      const selection = root.getSelection?.() ?? ownerDocument.getSelection();
      text = selection?.toString() ?? '';
    }
    return text.length > ${SURFACE_TEXT_MAX} ? '' : text;
  }
  return '';
})()`;
var stopScreencast = (page) => {
  if (page?.cdp.isOpen) void page.cdp.sendSession(page.sessionId, "Page.stopScreencast").catch(() => {
  });
};
var createSurface = (runtime) => {
  const waiters = /* @__PURE__ */ new Set();
  let page = null;
  let unsubscribe = null;
  let latest = null;
  let sequence = 0;
  let closed2 = false;
  let startPromise = null;
  let target = 0;
  let swallowEscapeUp = false;
  let lastPress = null;
  const clickCount = (event) => {
    if (event.type !== "pointer" || event.action === "move") return 0;
    if (event.action === "up") return lastPress?.count ?? 1;
    const now = Date.now();
    const continues = lastPress?.button === event.button && now - lastPress.at <= MULTI_CLICK_MS && Math.abs(event.x - lastPress.x) <= MULTI_CLICK_DISTANCE && Math.abs(event.y - lastPress.y) <= MULTI_CLICK_DISTANCE;
    lastPress = { at: now, x: event.x, y: event.y, button: event.button, count: continues ? lastPress.count + 1 : 1 };
    return lastPress.count;
  };
  const finishWaiter = (waiter, value) => {
    if (!waiters.delete(waiter)) return;
    clearTimeout(waiter.timer);
    waiter.signal?.removeEventListener("abort", waiter.onAbort);
    waiter.resolve(value);
  };
  const publish = (frame) => {
    latest = frame;
    for (const waiter of waiters) {
      if (frame.sequence > waiter.after) finishWaiter(waiter, frame);
    }
  };
  const detach = () => {
    unsubscribe?.();
    unsubscribe = null;
    stopScreencast(page);
    page = null;
  };
  const startSurface = async () => {
    const retryUntil = Date.now() + 2e3;
    for (; ; ) {
      const expected = target;
      const current2 = await runtime.surfacePage();
      if (closed2) throw new Error("Surface is closed");
      if (page?.sessionId === current2.sessionId && unsubscribe) return current2;
      detach();
      page = current2;
      unsubscribe = current2.cdp.onEvent((event) => {
        if (event.sessionId !== current2.sessionId || event.method !== "Page.screencastFrame") return;
        void current2.cdp.sendSession(current2.sessionId, "Page.screencastFrameAck", {
          sessionId: event.params.sessionId
        }).catch(() => {
        });
        const bytes = Buffer.from(String(event.params.data ?? ""), "base64");
        if (bytes.length === 0 || bytes.length > SURFACE_FRAME_MAX_BYTES) return;
        sequence += 1;
        publish({
          sequence,
          bytes,
          mime: "image/jpeg",
          width: Math.round((event.params.metadata?.deviceWidth ?? runtime.viewport?.width ?? 0) * runtime.scale),
          height: Math.round((event.params.metadata?.deviceHeight ?? runtime.viewport?.height ?? 0) * runtime.scale),
          title: runtime.title
        });
      });
      try {
        await current2.cdp.sendSession(current2.sessionId, "Page.startScreencast", {
          format: "jpeg",
          // DevTools is small text; 72 blurs it.
          quality: current2.devtools ? 90 : 72,
          everyNthFrame: 1
        });
      } catch (error) {
        detach();
        if (closed2 || Date.now() > retryUntil) throw error;
        await new Promise((resolve) => setTimeout(resolve, 50));
        continue;
      }
      if (closed2) {
        detach();
        throw new Error("Surface is closed");
      }
      if (expected === target) return current2;
      detach();
    }
  };
  const start = () => {
    if (closed2) return Promise.reject(new Error("Surface is closed"));
    if (!startPromise) startPromise = startSurface().catch((error) => {
      unsubscribe?.();
      unsubscribe = null;
      page = null;
      throw error;
    }).finally(() => {
      startPromise = null;
    });
    return startPromise;
  };
  return {
    async frame({ after, wait: wait2, signal }) {
      if (closed2) return null;
      signal?.throwIfAborted();
      await start();
      signal?.throwIfAborted();
      if (latest && latest.sequence > after) return latest;
      if (wait2 === 0) return null;
      return new Promise((resolve, reject2) => {
        const waiter = { after, signal, resolve, reject: reject2, timer: null, onAbort: null };
        waiter.onAbort = () => {
          if (!waiters.delete(waiter)) return;
          clearTimeout(waiter.timer);
          reject2(signal.reason ?? new DOMException("Frame request cancelled", "AbortError"));
        };
        waiter.timer = setTimeout(() => finishWaiter(waiter, null), wait2);
        waiter.timer.unref?.();
        signal?.addEventListener("abort", waiter.onAbort, { once: true });
        waiters.add(waiter);
      });
    },
    async input(events, theme = null) {
      const current2 = await start();
      const menu = current2.devtools ? null : runtime.contextMenu;
      for (const event of events) {
        if (event.type === "key" && event.key === "Escape" && event.action === "up" && swallowEscapeUp) {
          swallowEscapeUp = false;
          continue;
        }
        const secondary = menu !== null && event.type === "pointer" && event.button === 2;
        if (menu?.isOpen) {
          const dismissOnly = event.type === "wheel" || event.type === "key" && event.key === "Escape";
          if (dismissOnly || event.type === "key" || secondary && event.action === "down") await menu.close();
          if (dismissOnly) {
            swallowEscapeUp = event.type === "key";
            continue;
          }
        }
        if (runtime.dialog) return;
        if (secondary && event.action === "down") await menu.observe(current2).catch(() => {
        });
        await untilDialog(runtime, dispatchInput(current2, event, runtime.scale, clickCount(event)));
        if (secondary && event.action === "up") await menu.settle(current2, theme).catch(() => {
        });
      }
    },
    control(controller) {
      if (runtime.controller !== controller) void runtime.contextMenu.close();
      runtime.controller = controller;
    },
    resize(size) {
      return runtime.setPanelSize(size);
    },
    async clipboard() {
      const current2 = await start();
      const response = await current2.cdp.sendSession(current2.sessionId, "Runtime.evaluate", {
        expression: clipboardExpression,
        returnByValue: true
      });
      return typeof response.result?.value === "string" ? response.result.value : "";
    },
    // The active tab changed: stop streaming the old one and wake long polls so
    // the next request starts on the new tab.
    retarget() {
      target += 1;
      lastPress = null;
      detach();
      latest = null;
      for (const waiter of waiters) finishWaiter(waiter, null);
    },
    async close() {
      if (closed2) return;
      closed2 = true;
      for (const waiter of waiters) finishWaiter(waiter, null);
      await startPromise?.catch(() => {
      });
      detach();
    }
  };
};

// src/browser-runtime.js
var boundedText = (value, maximum = 1e3) => String(value ?? "").replace(/\s+/g, " ").trim().slice(0, maximum);
var createTab = (targetId, sessionId, openerId) => ({
  targetId,
  sessionId,
  openerId,
  // A page target's main frame shares the target's id.
  mainFrameId: targetId,
  url: "about:blank",
  title: "",
  isLoading: false,
  canGoBack: false,
  canGoForward: false,
  navigationRefresh: null,
  navigationStale: false,
  navigationTimer: null,
  problems: [],
  // A sign-in the page asked for and the service could not give, for the agent.
  authNotice: null,
  // Requests that got stored credentials; a second challenge means they were refused.
  authAnswered: /* @__PURE__ */ new Set(),
  compatibility: null,
  lastActive: 0,
  // An alert, confirm, or prompt waiting for the viewer's answer in the dock.
  dialog: null
});
var isScopePage = (info, contextId) => info?.type === "page" && info.browserContextId === contextId && info.subtype !== "prerender";
var createBrowserRuntime = ({
  chromePath = null,
  extensions = [],
  noSandbox = false,
  allowedOrigins = [],
  allowedNetworks = [],
  configPath = null,
  devServers = null,
  basicAuth = null,
  authCommand = null
} = {}) => {
  const chrome = createChromeProcess({ chromePath, extensions, noSandbox });
  const proxy = createPolicyProxy({
    grants: [...originGrants(allowedOrigins), ...networkGrants(allowedNetworks)],
    configPath,
    devServerGrants: devServers ? () => devServers.grants() : null
  });
  const shutdownController = new AbortController();
  const tabs = /* @__PURE__ */ new Map();
  const sessions = /* @__PURE__ */ new Map();
  const attaching = /* @__PURE__ */ new Map();
  const backgroundTargets = /* @__PURE__ */ new Set();
  const agentTargets = /* @__PURE__ */ new Set();
  let lastUsedTargetId = null;
  let targetCreation = Promise.resolve();
  const tabListeners = /* @__PURE__ */ new Set();
  let activeTargetId = null;
  let activations = 0;
  let nativeSelectEnabled = false;
  let cdp = null;
  let contextId = null;
  let tabUserAgent = null;
  let devtools = null;
  let eventCleanup = null;
  let startupPromise = null;
  let pagePromise = null;
  let actionQueue = Promise.resolve();
  let closed2 = false;
  let dead = null;
  const deathListeners = /* @__PURE__ */ new Set();
  let viewportConfig = { mode: "auto", source: "viewer", mobile: false, fixed: null, panel: null };
  let requestedScale = 1;
  let scale = 1;
  let primaryScreen = null;
  const effectiveViewport = () => {
    const size = viewportConfig.mode === "fixed" ? viewportConfig.fixed : viewportConfig.panel ? fitPanel(viewportConfig.panel) : presetViewport("desktop");
    return { width: size.width, height: size.height, mobile: viewportConfig.mobile, deviceScaleFactor: scale };
  };
  const devtoolsSize = () => ({ ...viewportConfig.panel ?? presetViewport("desktop"), deviceScaleFactor: scale });
  const markDead = () => {
    if (closed2 || dead) return;
    dead = new PhraseError("error.chromeStopped");
    shutdownController.abort(dead);
    for (const listener of deathListeners) listener(dead);
  };
  chrome.onExit(markDead);
  const activeTab = () => tabs.get(activeTargetId) ?? null;
  const problemsOf = (current2) => current2 ? [...current2.authNotice ? [{ level: "error", message: current2.authNotice.message, source: "http-auth" }] : [], ...current2.problems] : [];
  const runtime = {
    get viewport() {
      return effectiveViewport();
    },
    get viewportState() {
      const { width, height, mobile } = effectiveViewport();
      return { mode: viewportConfig.mode, source: viewportConfig.source, width, height, mobile };
    },
    controller: "none",
    agentActive: false,
    get chromePid() {
      return chrome.process?.pid ?? null;
    },
    get url() {
      return activeTab()?.url ?? "about:blank";
    },
    get title() {
      return activeTab()?.title ?? "";
    },
    get isLoading() {
      return activeTab()?.isLoading === true;
    },
    get canGoBack() {
      return activeTab()?.canGoBack === true;
    },
    get canGoForward() {
      return activeTab()?.canGoForward === true;
    },
    get dialog() {
      return activeTab()?.dialog ?? null;
    },
    get tabs() {
      return Array.from(tabs.values(), (current2) => ({
        id: current2.targetId,
        url: current2.url,
        title: current2.title,
        isLoading: current2.isLoading,
        active: current2.targetId === activeTargetId
      }));
    },
    get nativeSelectCompatibility() {
      return activeTab()?.compatibility.enabled ?? nativeSelectEnabled;
    },
    get nativeSelectCompatibilityError() {
      return activeTab()?.compatibility.error ?? "";
    },
    get devtoolsOpen() {
      return activeTargetId !== null && devtools?.targetId === activeTargetId;
    },
    // Frame pixels per CSS pixel.
    get scale() {
      return scale;
    },
    // Text copied from the page menu or DevTools, for the dock to put on the viewer's clipboard.
    get copyRequest() {
      if (!copyRequest || Date.now() - copyRequest.at > 1e4) return null;
      return { id: copyRequest.id, text: copyRequest.text };
    },
    get problemCounts() {
      const problems = problemsOf(activeTab());
      return {
        errors: problems.filter((problem) => problem.level === "error").length,
        warnings: problems.filter((problem) => problem.level === "warning").length
      };
    },
    consoleProblems(targetId = activeTargetId) {
      return problemsOf(tabs.get(targetId)).map((problem) => ({ ...problem }));
    },
    clearConsoleProblems(targetId = activeTargetId) {
      const current2 = tabs.get(targetId);
      if (current2) current2.problems.length = 0;
    }
  };
  const addProblem = (current2, problem) => {
    if (!problem.message) return;
    current2.problems.push(problem);
    if (current2.problems.length > 50) current2.problems.shift();
  };
  const pageOf = (current2) => ({ cdp, contextId, targetId: current2.targetId, sessionId: current2.sessionId });
  const notifyTabs = () => {
    for (const listener of tabListeners) listener();
  };
  const refreshNavigation = (current2) => {
    if (current2.navigationRefresh) {
      current2.navigationStale = true;
      return current2.navigationRefresh;
    }
    current2.navigationRefresh = (async () => {
      do {
        current2.navigationStale = false;
        try {
          const history = await cdp.sendSession(current2.sessionId, "Page.getNavigationHistory");
          const entries = Array.isArray(history.entries) ? history.entries : [];
          const index = Number.isInteger(history.currentIndex) ? history.currentIndex : -1;
          current2.canGoBack = index > 0;
          current2.canGoForward = index >= 0 && index < entries.length - 1;
          if (typeof entries[index]?.title === "string") current2.title = entries[index].title;
          if (typeof entries[index]?.url === "string" && entries[index].url) current2.url = entries[index].url;
        } catch {
        }
      } while (current2.navigationStale && !closed2 && tabs.get(current2.targetId) === current2);
    })().finally(() => {
      current2.navigationRefresh = null;
    });
    return current2.navigationRefresh;
  };
  const scheduleNavigationRefresh = (current2) => {
    if (current2.navigationTimer) return;
    current2.navigationTimer = setTimeout(() => {
      current2.navigationTimer = null;
      if (tabs.get(current2.targetId) === current2) void refreshNavigation(current2);
    }, 500);
    current2.navigationTimer.unref?.();
  };
  const activate = async (current2) => {
    if (activeTargetId === current2.targetId || tabs.get(current2.targetId) !== current2) return;
    const previous = activeTab();
    if (previous) inspector.endTab(previous.sessionId);
    if (devtools?.targetId) void devtools.close();
    activeTargetId = current2.targetId;
    activations += 1;
    current2.lastActive = activations;
    void contextMenu.close();
    surface.retarget();
    notifyTabs();
    await cdp.sendSession(current2.sessionId, "Page.bringToFront").catch(() => {
    });
  };
  const removeTab = (targetId) => {
    const current2 = tabs.get(targetId);
    if (!current2) return;
    tabs.delete(targetId);
    agentTargets.delete(targetId);
    sessions.delete(current2.sessionId);
    clearTimeout(current2.navigationTimer);
    contextMenu.forget(current2.sessionId);
    inspector.endTab(current2.sessionId);
    if (devtools?.targetId === targetId) void devtools.close();
    if (activeTargetId !== targetId) {
      notifyTabs();
      return;
    }
    activeTargetId = null;
    surface.retarget();
    const fallback = tabs.get(current2.openerId) ?? [...tabs.values()].reduce((best, candidate) => !best || candidate.lastActive > best.lastActive ? candidate : best, null);
    if (fallback) void activate(fallback);
    else notifyTabs();
  };
  const attachTab = (targetId, openerId = null) => {
    const known = tabs.get(targetId);
    if (known) return Promise.resolve(known);
    const pending = attaching.get(targetId);
    if (pending) return pending;
    const attached = (async () => {
      const sessionId = await cdp.attach(targetId);
      if (closed2) throw new Error("Browser runtime is closed");
      const current2 = createTab(targetId, sessionId, openerId);
      current2.compatibility = createNativeSelectCompatibility({
        ensurePage: async () => pageOf(current2),
        reportError: (message) => addProblem(current2, { level: "error", message, source: "browser" })
      });
      tabs.set(targetId, current2);
      sessions.set(sessionId, current2);
      await Promise.all([
        cdp.sendSession(sessionId, "Page.enable"),
        cdp.sendSession(sessionId, "Runtime.enable"),
        cdp.sendSession(sessionId, "Log.enable"),
        cdp.sendSession(sessionId, "Runtime.addBinding", { name: MENU_BINDING, executionContextName: MENU_WORLD }),
        ...tabUserAgent ? [cdp.sendSession(sessionId, "Emulation.setUserAgentOverride", tabUserAgent)] : [],
        // Chrome raises sign-in challenges only for requests it pauses. Pausing
        // documents is enough: the page's other requests reuse the sign-in.
        // Without basicAuth entries or the hand-over in config.json there is no
        // store, and no request waits.
        ...basicAuth ? [cdp.sendSession(sessionId, "Fetch.enable", {
          handleAuthRequests: true,
          patterns: [{ urlPattern: "*", resourceType: "Document" }]
        })] : []
      ]);
      await applyViewport(cdp, sessionId, runtime.viewport);
      if (nativeSelectEnabled) await current2.compatibility.setEnabled(true).catch(() => {
      });
      await refreshNavigation(current2);
      return current2;
    })().finally(() => attaching.delete(targetId));
    attaching.set(targetId, attached);
    return attached;
  };
  const handleTargetEvent = (event) => {
    const info = event.params.targetInfo;
    if (event.method === "Target.targetCreated") devtools?.targetCreated(info);
    if (event.method === "Target.targetCreated" && isScopePage(info, contextId)) {
      void attachTab(info.targetId, info.openerId ?? null).then(async (current2) => {
        await targetCreation;
        return backgroundTargets.delete(current2.targetId) ? current2 : activate(current2);
      }).catch(() => {
      });
    } else if (event.method === "Target.targetInfoChanged" && info) {
      const current2 = tabs.get(info.targetId);
      if (!current2) return;
      if (typeof info.url === "string") current2.url = info.url;
      if (typeof info.title === "string") current2.title = info.title;
    } else if (event.method === "Target.targetDestroyed") {
      if (devtools?.targetDestroyed(event.params.targetId)) {
        surface.retarget();
        notifyTabs();
      }
      removeTab(event.params.targetId);
    } else if (event.method === "Target.detachedFromTarget") {
      const current2 = sessions.get(event.params.sessionId);
      if (current2) removeTab(current2.targetId);
    }
  };
  let actionDialogs = null;
  const answerDialog = (current2, accept, promptText) => {
    current2.dialog = null;
    return cdp.sendSession(current2.sessionId, "Page.handleJavaScriptDialog", { accept, ...promptText === void 0 ? {} : { promptText } });
  };
  const answerForAgent = (current2) => {
    const { type, message } = current2.dialog;
    const accept = type === "alert" || type === "beforeunload";
    actionDialogs?.push({ type, message, answer: accept ? "accepted" : "dismissed" });
    void answerDialog(current2, accept).catch(() => {
    });
  };
  const dialogListeners = /* @__PURE__ */ new Set();
  const openDialog = (current2, { type, message, defaultPrompt }) => {
    current2.dialog = { type, message: boundedText(message), defaultPrompt: boundedText(defaultPrompt) };
    if (type === "beforeunload") void answerDialog(current2, true).catch(() => {
    });
    else if (runtime.agentActive) answerForAgent(current2);
    else for (const listener of dialogListeners) listener();
  };
  runtime.onDialog = (listener) => {
    dialogListeners.add(listener);
    return () => dialogListeners.delete(listener);
  };
  const answerAuth = (current2, params) => {
    const respond = (authChallengeResponse) => cdp.sendSession(current2.sessionId, "Fetch.continueWithAuth", {
      requestId: params.requestId,
      authChallengeResponse
    }).catch(() => {
    });
    const challenge = params.authChallenge ?? {};
    if (challenge.source !== "Server" || !basicAuth) return void respond({ response: "CancelAuth" });
    const origin = challenge.origin;
    const rejected = current2.authAnswered.has(params.requestId);
    if (rejected) basicAuth.reject(origin);
    const credentials = rejected ? null : basicAuth.lookup(origin);
    if (credentials) {
      if (current2.authAnswered.size > 100) current2.authAnswered.clear();
      current2.authAnswered.add(params.requestId);
      current2.authNotice = null;
      return void respond({ response: "ProvideCredentials", username: credentials.username, password: credentials.password });
    }
    current2.authAnswered.delete(params.requestId);
    if (params.resourceType === "Document" && params.frameId === current2.mainFrameId) {
      const intake = basicAuth.challenge(origin);
      current2.authNotice = {
        origin,
        message: authNoticeText({
          origin,
          intakeUrl: intake?.url ?? null,
          nodePath: authCommand?.nodePath ?? "node",
          entryPath: authCommand?.entryPath ?? "service/main.js",
          rejected
        })
      };
    }
    void respond({ response: "CancelAuth" });
  };
  const handleEvent = (event) => {
    if (!event.sessionId) {
      handleTargetEvent(event);
      return;
    }
    const current2 = sessions.get(event.sessionId);
    if (!current2) return;
    if (event.method === "Fetch.requestPaused") {
      void cdp.sendSession(current2.sessionId, "Fetch.continueRequest", { requestId: event.params.requestId }).catch(() => {
      });
      return;
    }
    if (event.method === "Fetch.authRequired") {
      answerAuth(current2, event.params);
      return;
    }
    inspector.event(current2.sessionId, event.method, event.params);
    if (event.method === "Page.frameNavigated" && event.params.frame?.id) {
      if (!event.params.frame.parentId) {
        current2.mainFrameId = event.params.frame.id;
        current2.problems.length = 0;
        contextMenu.forget(current2.sessionId);
        current2.url = event.params.frame.url;
        let origin = null;
        try {
          origin = new URL(current2.url).origin;
        } catch {
        }
        if (current2.authNotice && current2.authNotice.origin !== origin) current2.authNotice = null;
        void refreshNavigation(current2);
      }
      current2.compatibility.frameNavigated(event.params.frame.id);
    }
    if (event.method === "Page.frameDetached" && event.params.frameId) {
      current2.compatibility.frameDetached(event.params.frameId);
    }
    if (event.method === "Page.navigatedWithinDocument" && event.params.frameId === current2.mainFrameId) {
      current2.url = event.params.url;
      void refreshNavigation(current2);
    }
    if (event.method === "Page.frameStartedLoading" && event.params.frameId === current2.mainFrameId) {
      current2.isLoading = true;
    }
    if (event.method === "Page.frameStoppedLoading" && event.params.frameId === current2.mainFrameId) {
      current2.isLoading = false;
      void refreshNavigation(current2);
    }
    if (event.method === "Page.screencastFrame") scheduleNavigationRefresh(current2);
    if (event.method === "Page.javascriptDialogOpening") openDialog(current2, event.params);
    if (event.method === "Page.javascriptDialogClosed") {
      current2.dialog = null;
      if (current2.viewportStale) void applyViewport(cdp, current2.sessionId, effectiveViewport()).catch(() => {
      });
      current2.viewportStale = false;
    }
    if (event.method === "Runtime.bindingCalled" && event.params.name === MENU_BINDING) {
      contextMenu.handleBinding(current2.sessionId, event.params);
    }
    if (event.method === "Runtime.consoleAPICalled") {
      if (event.params.type !== "warning" && event.params.type !== "error") return;
      const message = event.params.args?.map((arg) => arg.value ?? arg.description).filter(Boolean).join(" ");
      addProblem(current2, { level: event.params.type, message: boundedText(message), source: "console" });
    }
    if (event.method === "Log.entryAdded") {
      const entry = event.params.entry;
      if (entry?.level !== "warning" && entry?.level !== "error") return;
      addProblem(current2, { level: entry.level, message: boundedText(entry.text), source: boundedText(entry.source || "log", 120) });
    }
  };
  const start = async () => {
    let nextCdp = null;
    let nextContextId = null;
    try {
      const [proxyAddress, processInfo] = await Promise.all([proxy.listen(), chrome.ensure()]);
      if (closed2) throw new Error("Browser runtime is closed");
      nextCdp = await connectCdp(processInfo.endpoint);
      const context = await nextCdp.send("Target.createBrowserContext", {
        proxyServer: proxyAddress,
        proxyBypassList: "<-loopback>"
      });
      if (typeof context.browserContextId !== "string") throw new Error("Chrome returned no browser context id");
      nextContextId = context.browserContextId;
      if (closed2) throw new Error("Browser runtime is closed");
      cdp = nextCdp;
      contextId = nextContextId;
      tabUserAgent = processInfo.userAgentOverride ?? null;
      devtools = createDevTools({
        cdp,
        endpoint: processInfo.endpoint,
        proxyAddress,
        scopeContextId: contextId,
        onCopy: (text2) => offerCopy(text2, { devtools: true })
      });
      cdp.onClose(markDead);
      eventCleanup = cdp.onEvent(handleEvent);
      await cdp.send("Target.setDiscoverTargets", { discover: true });
      await applyScale();
    } catch (error) {
      if (nextContextId && nextCdp?.isOpen) {
        await nextCdp.send("Target.disposeBrowserContext", { browserContextId: nextContextId }).catch(() => {
        });
      }
      nextCdp?.close();
      throw error;
    }
  };
  const ensureStarted = async () => {
    if (closed2) throw new Error("Browser runtime is closed");
    if (dead) throw dead;
    if (cdp?.isOpen && contextId) return;
    if (!startupPromise) startupPromise = start().catch((error) => {
      startupPromise = null;
      throw error;
    });
    await startupPromise;
  };
  const openTab = async ({ background = false } = {}) => {
    await ensureStarted();
    const creation = cdp.send("Target.createTarget", { url: "about:blank", browserContextId: contextId, newWindow: true, background }).then((target) => {
      if (typeof target.targetId !== "string") throw new Error("Chrome returned no page target id");
      if (background) backgroundTargets.add(target.targetId);
      return target;
    });
    targetCreation = creation.catch(() => {
    });
    const current2 = await attachTab((await creation).targetId);
    if (closed2) throw new Error("Browser runtime is closed");
    if (!background) await activate(current2);
    return current2;
  };
  runtime.ensurePage = async () => {
    if (dead) throw dead;
    const current2 = activeTab();
    if (current2) return pageOf(current2);
    if (!pagePromise) pagePromise = openTab().finally(() => {
      pagePromise = null;
    });
    return pageOf(await pagePromise);
  };
  const agentTab = async (tabId) => {
    if (tabId === void 0) {
      const own = tabs.get(lastUsedTargetId) ?? tabs.get([...agentTargets].at(-1));
      if (own) return own;
      await runtime.ensurePage();
      return activeTab();
    }
    const current2 = tabs.get(tabId);
    if (!current2) throw new Error(`This chat's browser has no tab ${JSON.stringify(String(tabId))}. Use an id from browser.snapshot's tabs.`);
    return current2;
  };
  const useTab = (current2) => {
    lastUsedTargetId = current2.targetId;
    return pageOf(current2);
  };
  runtime.agentPage = async (tabId) => useTab(await agentTab(tabId));
  runtime.surfacePage = async () => {
    const page = await runtime.ensurePage();
    return devtools?.targetId === page.targetId ? devtools.page : page;
  };
  runtime.agentOpenPage = async (tabId) => {
    const current2 = await agentTab(tabId);
    if (tabId !== void 0) return useTab(current2);
    const untouched = current2.url === "about:blank" && !current2.canGoBack && !current2.canGoForward;
    const opened = untouched ? current2 : await openTab({ background: true });
    agentTargets.delete(opened.targetId);
    agentTargets.add(opened.targetId);
    return useTab(opened);
  };
  runtime.agentCloseTab = async (tabId) => {
    const targetId = tabId ?? [...agentTargets].at(-1);
    if (targetId === void 0) throw new Error("The agent has no tab of its own open in this chat's browser; browser.close closes only tabs browser.open opened.");
    if (!tabs.has(targetId)) throw new Error(`This chat's browser has no tab ${JSON.stringify(String(targetId))}. Use an id from browser.snapshot's tabs.`);
    if (!agentTargets.has(targetId)) throw new Error(`Tab ${JSON.stringify(targetId)} was not opened by the agent, so it stays open; browser.close closes only tabs browser.open opened.`);
    await cdp.send("Target.closeTarget", { targetId });
    removeTab(targetId);
    return targetId;
  };
  runtime.setNativeSelectCompatibility = async (enabled) => {
    await runtime.ensurePage();
    const active = activeTab();
    await active.compatibility.setEnabled(enabled);
    nativeSelectEnabled = enabled;
    await Promise.allSettled([...tabs.values()].filter((current2) => current2 !== active).map((current2) => current2.compatibility.setEnabled(enabled)));
  };
  const applyViewportToTabs = async () => {
    const page = await runtime.ensurePage();
    const viewport = effectiveViewport();
    const ready = [...tabs.values()].filter((current2) => {
      current2.viewportStale = current2.dialog !== null;
      return !current2.viewportStale;
    });
    if (ready.some((current2) => current2.sessionId === page.sessionId)) await applyViewport(page.cdp, page.sessionId, viewport);
    await Promise.allSettled(ready.filter((current2) => current2.sessionId !== page.sessionId).map((current2) => applyViewport(cdp, current2.sessionId, viewport)));
  };
  const applyScale = async () => {
    if (requestedScale === scale || primaryScreen === false || !cdp) return;
    const next = requestedScale;
    try {
      if (!primaryScreen) {
        const [screen] = (await cdp.send("Emulation.getScreenInfos")).screenInfos;
        primaryScreen = { id: screen.id, width: screen.width, height: screen.height };
      }
      await cdp.send("Emulation.updateScreen", {
        screenId: primaryScreen.id,
        width: Math.round(primaryScreen.width * next),
        height: Math.round(primaryScreen.height * next),
        devicePixelRatio: next
      });
    } catch {
      primaryScreen ||= false;
      return;
    }
    scale = next;
    const viewport = effectiveViewport();
    await Promise.allSettled([...tabs.values()].map(async (current2) => {
      if (current2.dialog) {
        current2.viewportStale = true;
        return;
      }
      if (viewport.mobile) await cdp.sendSession(current2.sessionId, "Emulation.clearDeviceMetricsOverride");
      await applyViewport(cdp, current2.sessionId, viewport);
    }));
    await devtools?.resize(devtoolsSize());
  };
  runtime.configureViewport = async ({ mode, source, width, height, mobile }) => {
    viewportConfig = {
      ...viewportConfig,
      mode,
      source,
      fixed: mode === "fixed" ? { width, height } : viewportConfig.fixed,
      mobile: typeof mobile === "boolean" ? mobile : viewportConfig.mobile
    };
    await applyViewportToTabs();
  };
  runtime.applyAgentViewport = (mode) => {
    const preset = presetViewport(mode);
    return preset ? runtime.configureViewport({ mode: "fixed", source: "agent", ...preset }) : runtime.configureViewport({ mode: "auto", source: "agent", mobile: false });
  };
  runtime.setPanelSize = async (size) => {
    viewportConfig = { ...viewportConfig, panel: { width: size.width, height: size.height } };
    requestedScale = viewerScale(size.scale);
    await applyScale();
    if (viewportConfig.mode === "auto") await applyViewportToTabs();
    await devtools?.resize(devtoolsSize());
    const { width, height } = effectiveViewport();
    return { width, height };
  };
  runtime.command = async (name, parameters = {}) => {
    if (closed2) throw new Error("Browser runtime is closed");
    await contextMenu.close();
    if (name === "tab-new") {
      await openTab();
      return;
    }
    if (name === "devtools") {
      if (parameters.open) {
        const page2 = await runtime.ensurePage();
        if (devtools.targetId === page2.targetId) return;
        await devtools.open(page2.targetId, { size: devtoolsSize(), colorScheme: parameters.colorScheme }).catch(async (error) => {
          await devtools.close();
          throw error;
        });
      } else {
        await devtools?.close();
      }
      surface.retarget();
      notifyTabs();
      return;
    }
    if (name === "tab-select" || name === "tab-close") {
      const selected = tabs.get(parameters.tabId);
      if (!selected) throw new PhraseError("error.tabGone");
      if (name === "tab-select") {
        await activate(selected);
        return;
      }
      await cdp.send("Target.closeTarget", { targetId: selected.targetId });
      removeTab(selected.targetId);
      return;
    }
    const page = await runtime.ensurePage();
    const current2 = activeTab();
    const send = (method, params) => page.cdp.sendSession(page.sessionId, method, params);
    if (name === "navigate") {
      const url = new URL(parameters.url);
      if (url.protocol !== "http:" && url.protocol !== "https:") throw new PhraseError("error.absoluteUrl");
      runtime.clearConsoleProblems();
      const result = await send("Page.navigate", { url: url.href });
      if (result.errorText) throw new PhraseError("error.navigationFailed", { reason: result.errorText });
    } else if (name === "back" || name === "forward") {
      const history = await send("Page.getNavigationHistory");
      const entry = history.entries?.[history.currentIndex + (name === "back" ? -1 : 1)];
      if (!entry) throw new PhraseError(name === "back" ? "error.nothingBack" : "error.nothingForward");
      await send("Page.navigateToHistoryEntry", { entryId: entry.id });
    } else if (name === "reload") {
      runtime.clearConsoleProblems();
      await send("Page.reload");
    } else if (name === "stop") {
      await send("Page.stopLoading").catch(async () => {
        const world = await send("Page.createIsolatedWorld", { frameId: current2.mainFrameId, worldName: "openchamber-stop" });
        await send("Runtime.evaluate", { contextId: world.executionContextId, expression: "window.stop()" });
      });
    } else {
      throw new Error(`Unsupported browser command: ${name}`);
    }
    await refreshNavigation(current2);
  };
  const execute = createBrowserActions(runtime);
  const surface = createSurface(runtime);
  let copyRequest = null;
  const offerCopy = (text2, { devtools: devtools2 = false } = {}) => {
    copyRequest = { id: crypto6.randomUUID(), text: text2.length > GUEST_CLIPBOARD_TEXT_MAX ? null : text2, at: Date.now(), devtools: devtools2 };
  };
  const contextMenu = createContextMenu({
    navigationState: () => ({ canGoBack: runtime.canGoBack, canGoForward: runtime.canGoForward }),
    readSelection: () => surface.clipboard(),
    onAction: (action, selection) => {
      if (action === "back" || action === "forward" || action === "reload") {
        void runtime.command(action).catch(() => {
        });
      } else if (action === "copy") {
        offerCopy(selection);
      }
    }
  });
  runtime.contextMenu = contextMenu;
  const inspector = createInspector({ send: (sessionId, method, params) => cdp.sendSession(sessionId, method, params) });
  runtime.inspector = inspector;
  runtime.inspectorStart = async () => {
    await runtime.ensurePage();
    return inspector.start(activeTab());
  };
  runtime.perform = (action, parameters, callerSignal) => {
    if (closed2) return Promise.reject(new Error("Browser runtime is closed"));
    if (runtime.controller === "user") {
      return Promise.reject(new Error("The user controls the browser. Wait for them to hand control back."));
    }
    const signal = callerSignal ? AbortSignal.any([callerSignal, shutdownController.signal]) : shutdownController.signal;
    const operation = actionQueue.catch(() => {
    }).then(async () => {
      signal.throwIfAborted();
      if (runtime.controller === "user") {
        throw new Error("The user controls the browser. Wait for them to hand control back.");
      }
      await contextMenu.close();
      runtime.agentActive = true;
      const dialogs = [];
      actionDialogs = dialogs;
      for (const current2 of tabs.values()) if (current2.dialog) answerForAgent(current2);
      try {
        const data = await execute(action, parameters, signal);
        await (tabs.get(data?.tabId ?? parameters?.tabId ?? lastUsedTargetId) ?? activeTab())?.compatibility.whenIdle();
        return dialogs.length > 0 ? { ...data, dialogs } : data;
      } finally {
        runtime.agentActive = false;
        actionDialogs = null;
      }
    });
    actionQueue = operation;
    return operation;
  };
  runtime.answerDialog = async (accept, promptText) => {
    const current2 = activeTab();
    if (!current2?.dialog) throw new PhraseError("error.noDialog");
    await answerDialog(current2, accept, current2.dialog.type === "prompt" && accept ? promptText ?? "" : void 0);
  };
  runtime.surfaceFrame = (request) => surface.frame(request);
  runtime.surfaceInput = (events, theme) => surface.input(events, theme);
  runtime.surfaceControl = (controller) => surface.control(controller);
  runtime.surfaceResize = (size) => surface.resize(size);
  runtime.surfaceClipboard = async () => {
    if (copyRequest?.devtools && copyRequest.text && Date.now() - copyRequest.at < 1e3) {
      const { text: text2 } = copyRequest;
      copyRequest = null;
      return text2;
    }
    return surface.clipboard();
  };
  runtime.onDead = (listener) => {
    deathListeners.add(listener);
    return () => deathListeners.delete(listener);
  };
  runtime.onTabsChanged = (listener) => {
    tabListeners.add(listener);
    return () => tabListeners.delete(listener);
  };
  runtime.close = async () => {
    if (closed2) return;
    closed2 = true;
    basicAuth?.close?.();
    shutdownController.abort(new DOMException("Browser runtime stopped", "AbortError"));
    await chrome.close();
    cdp?.close();
    await devtools?.dispose();
    await surface.close();
    inspector.close();
    await pagePromise?.catch(() => {
    });
    await actionQueue.catch(() => {
    });
    eventCleanup?.();
    for (const current2 of tabs.values()) clearTimeout(current2.navigationTimer);
    await proxy.close();
    contextId = null;
    tabs.clear();
    sessions.clear();
    activeTargetId = null;
  };
  return runtime;
};

// src/dev-servers.js
import { spawn as spawnProcess } from "node:child_process";
import fs4 from "node:fs/promises";
var SCAN_TIMEOUT_MS = 2500;
var CACHE_TTL_MS = 3e3;
var IGNORED_PORTS = /* @__PURE__ */ new Set([22, 53, 445, 631, 3306, 5432, 6379, 9229, 27017]);
var LOOPBACK_V4 = /* @__PURE__ */ new Set(["127.0.0.1", "localhost"]);
var LOOPBACK_V6 = /* @__PURE__ */ new Set(["[::1]", "::1"]);
var WILDCARD = /* @__PURE__ */ new Set(["*", "0.0.0.0", "[::]", "::"]);
var toPort = (value) => {
  const port = Number.parseInt(String(value ?? "").trim(), 10);
  return Number.isInteger(port) && port > 0 && port <= 65535 ? port : null;
};
var loopbackHosts = (host) => {
  const value = String(host ?? "").trim().toLowerCase();
  if (WILDCARD.has(value)) return ["127.0.0.1", "::1"];
  if (LOOPBACK_V4.has(value)) return ["127.0.0.1"];
  if (LOOPBACK_V6.has(value)) return ["::1"];
  return [];
};
var splitHostPort = (value) => {
  const raw = String(value ?? "").trim();
  if (raw.startsWith("[")) {
    const close = raw.indexOf("]");
    return close === -1 || raw[close + 1] !== ":" ? null : { host: raw.slice(0, close + 1), port: raw.slice(close + 2) };
  }
  const separator = raw.lastIndexOf(":");
  return separator === -1 ? null : { host: raw.slice(0, separator), port: raw.slice(separator + 1) };
};
var parseLsofListeners = (output) => {
  const listeners = [];
  let pid = null;
  for (const line of String(output ?? "").split("\n")) {
    if (line[0] === "p") {
      const parsed = Number.parseInt(line.slice(1), 10);
      pid = Number.isInteger(parsed) ? parsed : null;
    } else if (line[0] === "n" && !line.includes("->")) {
      const parsed = splitHostPort(line.slice(1));
      const port = toPort(parsed?.port);
      if (port !== null) listeners.push({ port, pid, hosts: loopbackHosts(parsed.host), inode: null });
    }
  }
  return listeners;
};
var PROC_LISTEN = "0A";
var PROC_V4 = { "00000000": ["127.0.0.1", "::1"], "0100007F": ["127.0.0.1"] };
var PROC_V6 = { "00000000000000000000000000000000": ["127.0.0.1", "::1"], "00000000000000000000000001000000": ["::1"] };
var parseProcListeners = (output, family) => {
  const addresses = family === 6 ? PROC_V6 : PROC_V4;
  const listeners = [];
  for (const line of String(output ?? "").split("\n")) {
    const parts = line.trim().split(/\s+/);
    if (parts.length < 10 || parts[3] !== PROC_LISTEN) continue;
    const [address, portHex] = parts[1].split(":");
    const port = Number.parseInt(portHex, 16);
    if (!Number.isInteger(port) || port <= 0 || port > 65535) continue;
    listeners.push({ port, pid: null, hosts: addresses[address?.toUpperCase()] ?? [], inode: parts[9] });
  }
  return listeners;
};
var excludedProcesses = (parents, { selfPid, hostPid }) => {
  const excluded = /* @__PURE__ */ new Set([selfPid, hostPid]);
  for (const [pid, parent] of parents) if (parent === hostPid) excluded.add(pid);
  const pending = [selfPid];
  while (pending.length) {
    const parent = pending.pop();
    for (const [pid, candidate] of parents) {
      if (candidate === parent && !excluded.has(pid)) {
        excluded.add(pid);
        pending.push(pid);
      }
    }
  }
  return excluded;
};
var devServerGrants = (listeners, isExcluded) => {
  const excludedPorts = new Set(listeners.filter(isExcluded).map((listener) => listener.port));
  const grants = /* @__PURE__ */ new Map();
  for (const listener of listeners) {
    if (excludedPorts.has(listener.port) || IGNORED_PORTS.has(listener.port)) continue;
    for (const host of listener.hosts) grants.set(`${host} ${listener.port}`, { host, port: listener.port });
  }
  return [...grants.values()];
};
var runCommand = (spawn2, command, args) => new Promise((resolve) => {
  let child;
  try {
    child = spawn2(command, args, { windowsHide: true, stdio: ["ignore", "pipe", "ignore"] });
  } catch {
    resolve(null);
    return;
  }
  let stdout = "";
  let settled = false;
  const finish = (value) => {
    if (settled) return;
    settled = true;
    clearTimeout(timer);
    try {
      child.kill();
    } catch {
    }
    resolve(value);
  };
  const timer = setTimeout(() => finish(null), SCAN_TIMEOUT_MS);
  child.stdout?.on("data", (chunk) => {
    stdout += String(chunk);
  });
  child.on("error", () => finish(null));
  child.on("close", (code) => finish(code === 0 || stdout ? stdout : null));
});
var createDevServerScanner = ({
  platform = process.platform,
  spawn: spawn2 = spawnProcess,
  files = fs4,
  selfPid = process.pid,
  hostPid = process.ppid,
  now = Date.now
} = {}) => {
  let cache = null;
  const processParents = async () => {
    if (platform === "linux") {
      const parents = /* @__PURE__ */ new Map();
      for (const entry of await files.readdir("/proc")) {
        if (!/^\d+$/.test(entry)) continue;
        const stat = await files.readFile(`/proc/${entry}/stat`, "utf8").catch(() => null);
        const fields = stat?.slice(stat.lastIndexOf(")") + 2).split(" ");
        const parent = Number.parseInt(fields?.[1] ?? "", 10);
        if (Number.isInteger(parent)) parents.set(Number(entry), parent);
      }
      return parents;
    }
    if (platform === "darwin") {
      const output = await runCommand(spawn2, "ps", ["-A", "-o", "pid=,ppid="]);
      if (output === null) return null;
      return new Map(output.trim().split("\n").map((line) => line.trim().split(/\s+/).map(Number)).filter(([pid, parent]) => Number.isInteger(pid) && Number.isInteger(parent)));
    }
    return null;
  };
  const socketInodes = async (pids) => {
    const inodes = /* @__PURE__ */ new Set();
    for (const pid of pids) {
      const entries = await files.readdir(`/proc/${pid}/fd`).catch((error) => error?.code === "ENOENT" ? [] : null);
      if (entries === null) return null;
      for (const entry of entries) {
        const target = await files.readlink(`/proc/${pid}/fd/${entry}`).catch(() => "");
        const match2 = /^socket:\[(\d+)\]$/.exec(target);
        if (match2) inodes.add(match2[1]);
      }
    }
    return inodes;
  };
  const discover = async () => {
    const parents = await processParents();
    if (!parents) return [];
    const excluded = excludedProcesses(parents, { selfPid, hostPid });
    const lsof = await runCommand(spawn2, "lsof", ["-iTCP", "-sTCP:LISTEN", "-P", "-n", "-F", "pcn"]);
    if (lsof !== null) {
      const listeners = parseLsofListeners(lsof);
      return devServerGrants(listeners, (listener) => listener.pid === null || excluded.has(listener.pid));
    }
    if (platform !== "linux") return [];
    const tables = await Promise.all([["/proc/net/tcp", 4], ["/proc/net/tcp6", 6]].map(async ([path5, family]) => {
      const table = await files.readFile(path5, "utf8").catch(() => null);
      return table === null ? null : parseProcListeners(table, family);
    }));
    if (tables.every((table) => table === null)) return [];
    const inodes = await socketInodes(excluded);
    if (!inodes) return [];
    return devServerGrants(tables.flatMap((table) => table ?? []), (listener) => inodes.has(listener.inode));
  };
  return {
    // Grants for the loopback dev servers listening right now. A failed scan
    // grants nothing rather than something uncertain.
    async grants() {
      if (cache && now() - cache.at < CACHE_TTL_MS) return cache.grants;
      const grants = await discover().catch(() => []);
      cache = { at: now(), grants };
      return grants;
    }
  };
};

// src/service.js
import crypto9 from "node:crypto";
import http2 from "node:http";
import net3 from "node:net";

// src/handback-wait.js
import crypto7 from "node:crypto";
var PROCESS_ID = crypto7.randomUUID();
var closed = (id) => ({ id, fired: true, summary: "The server browser of this chat closed before the user handed it back." });
var startHandbackWait = (runtime, { type, session }) => {
  if (type !== "handback") return { ok: false, error: `This service has no wait "${type}".` };
  const scope = runtime.state().scopes.find((candidate) => candidate.sessionId === session.id && (session.directory === null || candidate.directory === session.directory));
  if (!scope) return { ok: false, error: "This chat has no server browser yet. Open the page the user needs first." };
  return { ok: true, state: { process: PROCESS_ID, scope: scope.id, handbacks: scope.handbacks } };
};
var checkHandbackWait = (runtime, { id, state }) => {
  if (state?.process !== PROCESS_ID) return closed(id);
  const scope = runtime.state().scopes.find((candidate) => candidate.id === state.scope);
  if (!scope) return closed(id);
  if (scope.handbacks > state.handbacks) return { id, fired: true, summary: "The user handed the server browser back." };
  return { id, fired: false };
};

// src/status-section.js
import { spawn as spawnProcess2 } from "node:child_process";
import crypto8 from "node:crypto";
import fs5 from "node:fs/promises";
var STEP_SECONDS = 30;
var CHART_POINTS = 60;
var CHART_GAP_MS = 3 * STEP_SECONDS * 1e3;
var LABEL_MAX = 60;
var TEXT_MAX = 200;
var clip = (text2, max) => text2.length > max ? `${text2.slice(0, max - 1)}\u2026` : text2;
var scopeKey = (id) => crypto8.createHash("sha256").update(id).digest("hex").slice(0, 16);
var formatBytes = (bytes, locale) => bytes >= 1024 ** 3 ? `${formatNumber(bytes / 1024 ** 3, { minimumFractionDigits: 1, maximumFractionDigits: 1, locale })} GB` : `${formatNumber(Math.max(1, Math.round(bytes / 1024 ** 2)), { locale })} MB`;
var pageHost = (url) => {
  try {
    return new URL(url).host;
  } catch {
    return "";
  }
};
var subtree = (processes, root) => {
  const children = /* @__PURE__ */ new Map();
  for (const [pid, { parent }] of processes) {
    const siblings = children.get(parent);
    if (siblings) siblings.push(pid);
    else children.set(parent, [pid]);
  }
  const seen = /* @__PURE__ */ new Set();
  const pending = [root];
  while (pending.length > 0) {
    const pid = pending.pop();
    if (seen.has(pid) || !processes.has(pid)) continue;
    seen.add(pid);
    pending.push(...children.get(pid) ?? []);
  }
  return [...seen];
};
var treeBytes = (processes, roots) => new Map(roots.filter((root) => processes.has(root)).map((root) => [root, subtree(processes, root).reduce((sum, pid) => sum + processes.get(pid).bytes, 0)]));
var UNITS2 = { B: 1, K: 1024, M: 1024 ** 2, G: 1024 ** 3, T: 1024 ** 4 };
var parseTop = (output) => {
  const processes = /* @__PURE__ */ new Map();
  for (const line of String(output ?? "").split("\n")) {
    const match2 = /^\s*(\d+)\s+(\d+)\s+(\d+(?:\.\d+)?)([BKMGT])[+-]?\s*$/.exec(line);
    if (match2) processes.set(Number(match2[1]), { parent: Number(match2[2]), bytes: Math.round(Number(match2[3]) * UNITS2[match2[4]]) });
  }
  return processes;
};
var parsePs = (output) => {
  const processes = /* @__PURE__ */ new Map();
  for (const line of String(output ?? "").split("\n")) {
    const [pid, parent] = line.trim().split(/\s+/).map(Number);
    if (Number.isInteger(pid) && Number.isInteger(parent)) processes.set(pid, { parent, bytes: 0 });
  }
  return processes;
};
var parseWin32 = (output) => {
  const processes = /* @__PURE__ */ new Map();
  for (const line of String(output ?? "").split(/\r?\n/)) {
    const match2 = /^\s*(\d+)\s+(\d+)\s+(\d+)\s*$/.exec(line);
    if (match2) processes.set(Number(match2[1]), { parent: Number(match2[2]), bytes: Number(match2[3]) });
  }
  return processes;
};
var WIN32_PROCESS_QUERY = "Get-CimInstance Win32_Process -Property ProcessId,ParentProcessId,PrivatePageCount | ForEach-Object { '{0} {1} {2}' -f $_.ProcessId,$_.ParentProcessId,$_.PrivatePageCount }";
var createMemoryReader = ({ platform = process.platform, spawn: spawn2 = spawnProcess2, files = fs5 } = {}) => async (roots) => {
  if (platform === "darwin") {
    const output2 = await runCommand(spawn2, "top", ["-l", "1", "-stats", "pid,ppid,mem"]);
    return output2 === null ? null : treeBytes(parseTop(output2), roots);
  }
  if (platform === "win32") {
    const output2 = await runCommand(spawn2, "powershell", ["-NoProfile", "-NonInteractive", "-Command", WIN32_PROCESS_QUERY]);
    return output2 === null ? null : treeBytes(parseWin32(output2), roots);
  }
  if (platform !== "linux") return null;
  const output = await runCommand(spawn2, "ps", ["-A", "-o", "pid=,ppid="]);
  if (output === null) return null;
  const processes = parsePs(output);
  for (const pid of roots.flatMap((root) => subtree(processes, root))) {
    const rollup = await files.readFile(`/proc/${pid}/smaps_rollup`, "utf8").catch((error) => error?.code === "ENOENT" ? "" : null);
    if (rollup === null || rollup === "" && roots.includes(pid)) return null;
    processes.get(pid).bytes = Number(/^Pss:\s+(\d+) kB$/m.exec(rollup)?.[1] ?? 0) * 1024;
  }
  return treeBytes(processes, roots);
};
var statusView = (state, { directory = null, memory = null, history = [], locale = "en" } = {}) => {
  const rows = [];
  const scopes = state.scopes;
  const bytesOf = (scope) => memory?.get(scope.chromePid);
  if (memory) {
    const total = scopes.reduce((sum, scope) => sum + (bytesOf(scope) ?? 0), 0);
    rows.push({
      kind: "line",
      id: "chrome",
      label: "Chrome",
      content: { kind: "chart", values: history, unit: "bytes", step: STEP_SECONDS },
      value: formatBytes(total, locale),
      tooltip: t("section.memory", { n: scopes.length }, locale)
    });
  }
  const own = directory ? scopes.filter((scope) => scope.directory === directory) : scopes;
  for (const scope of own) {
    const key = scopeKey(scope.id);
    const inControl = state.controller === "user" && scope.selected;
    const activity = t(scope.agentActive ? "section.agentWorking" : inControl ? "section.youControl" : "section.idle", {}, locale);
    const { errors = 0, warnings = 0 } = scope.problems ?? {};
    const tabs = scope.tabs?.length ?? 0;
    const bytes = scopes.length > 1 ? bytesOf(scope) : void 0;
    rows.push({
      kind: "line",
      id: `browser-${key}`,
      label: clip(scope.title || pageHost(scope.url) || t("dock.newTab", {}, locale), LABEL_MAX),
      dot: scope.agentActive ? "warning" : inControl ? "accent" : "success",
      value: bytes === void 0 ? void 0 : formatBytes(bytes, locale),
      valueTone: bytes === void 0 ? void 0 : "muted",
      badge: errors > 0 ? { label: `\u2715 ${formatNumber(errors, { locale })}`, tone: "error" } : warnings > 0 ? { label: `\u26A0 ${formatNumber(warnings, { locale })}`, tone: "warning" } : void 0,
      tooltip: clip([
        activity,
        scope.url === "about:blank" ? null : scope.url,
        t("section.tabs", { n: tabs }, locale),
        t("section.chat", { id: scope.sessionId }, locale)
      ].filter(Boolean).join(" \xB7 "), TEXT_MAX),
      actions: [{
        kind: "button",
        id: `close-${key}`,
        label: t("section.close", {}, locale),
        variant: "outline",
        // The host shows this in the button itself.
        confirm: t("section.closeConfirm", {}, locale)
      }]
    });
  }
  if (own.length === 0) {
    rows.push({
      kind: "note",
      id: "none",
      tone: "muted",
      text: t(directory ? "section.noneInProject" : "section.noneYet", {}, locale)
    });
  }
  return { rows };
};
var createStatusSection = ({ runtime, readMemory = createMemoryReader(), now = Date.now }) => {
  let memory = null;
  let history = [];
  let sampledAt = -Infinity;
  let sampledPids = "";
  let sampling = null;
  const sample = (pids) => {
    const key = pids.join(" ");
    if (sampling) return sampling;
    if (now() - sampledAt < STEP_SECONDS * 1e3 && key === sampledPids) return Promise.resolve();
    sampling = (async () => {
      const at = now();
      const next = pids.length > 0 ? await readMemory(pids).catch(() => null) : null;
      if (!next || next.size === 0) {
        memory = null;
        history = [];
      } else {
        if (at - sampledAt > CHART_GAP_MS) history = [];
        memory = next;
        history = [...history, [...next.values()].reduce((sum, bytes) => sum + bytes, 0)].slice(-CHART_POINTS);
      }
      sampledAt = at;
      sampledPids = key;
    })().finally(() => {
      sampling = null;
    });
    return sampling;
  };
  return {
    async view(directory, locale) {
      await sample(runtime.state().scopes.map((scope) => scope.chromePid).filter(Number.isInteger));
      return statusView(runtime.state(), { directory, memory, history, locale });
    },
    async act(id) {
      const scope = runtime.state().scopes.find((candidate) => id === `close-${scopeKey(candidate.id)}`);
      if (!scope) throw new PhraseError("error.alreadyClosed");
      await runtime.closeScope(scope.id);
    }
  };
};

// src/service.js
var BODY_MAX_BYTES = 17 * 1024 * 1024;
var json = (response, status, body) => {
  const bytes = Buffer.from(JSON.stringify(body));
  response.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": bytes.length
  });
  response.end(bytes);
};
var text = (response, status, body) => {
  response.writeHead(status, { "content-type": "text/plain; charset=utf-8" });
  response.end(body);
};
var authorized = (request, token) => {
  const header = request.headers.authorization;
  if (typeof header !== "string" || !header.startsWith("Bearer ")) return false;
  const provided = Buffer.from(header.slice(7));
  const expected = Buffer.from(token);
  return provided.length === expected.length && crypto9.timingSafeEqual(provided, expected);
};
var withScheme = (address) => {
  if (/^[a-z][a-z\d+.-]*:\/\//i.test(address)) return address;
  const host = address.split(/[/?#]/, 1)[0].replace(/:\d*$/, "").replace(/^\[(.*)\]$/, "$1").toLowerCase();
  return `${host === "localhost" || net3.isIP(host) ? "http" : "https"}://${address}`;
};
var readBody = async (request) => {
  const contentLength = Number(request.headers["content-length"] ?? 0);
  if (Number.isFinite(contentLength) && contentLength > BODY_MAX_BYTES) throw new Error("Request body is too large");
  const chunks = [];
  let length = 0;
  for await (const chunk of request) {
    length += chunk.length;
    if (length > BODY_MAX_BYTES) throw new Error("Request body is too large");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks, length).toString("utf8");
};
var queryInteger = (url, name, fallback, maximum) => {
  const raw = url.searchParams.get(name);
  if (raw === null) return fallback;
  if (!/^\d+$/.test(raw)) return null;
  const value = Number(raw);
  return Number.isSafeInteger(value) && value <= maximum ? value : null;
};
var errorMessage = (error, locale = "en") => {
  if (error instanceof PhraseError) return error.say(locale);
  if (error instanceof DOMException && error.name === "AbortError") return t("error.cancelled", {}, locale);
  if (error instanceof DOMException && error.name === "TimeoutError") return t("error.timeout", {}, locale);
  if (error instanceof Error && error.message.trim()) return error.message;
  return t("error.unknown", {}, locale);
};
var surfaceTitleHeader = (value) => Array.from(String(value ?? ""), (character) => {
  const codePoint = character.codePointAt(0);
  if (codePoint <= 31 || codePoint >= 127 && codePoint <= 159) return " ";
  if (codePoint > 255) return "?";
  return character;
}).join("").trim().slice(0, SURFACE_TITLE_MAX);
var readObjectBody = async (request) => {
  try {
    const parsed = JSON.parse(await readBody(request));
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
};
var stringProperty = (value, name) => typeof value?.[name] === "string" && value[name].length > 0 ? value[name] : null;
var generationProperty = (value) => Number.isInteger(value?.generation) && value.generation >= 0 ? value.generation : null;
var viewportDimension = (value) => Number.isInteger(value) && value >= 1 && value <= MAX_VIEWPORT_DIMENSION;
var readViewportRequest = (value) => {
  if (typeof value?.mobile !== "boolean") return null;
  if (value.mode === "auto") return { mode: "auto", mobile: value.mobile };
  if (value.mode !== "fixed" || !viewportDimension(value.width) || !viewportDimension(value.height)) return null;
  return { mode: "fixed", width: value.width, height: value.height, mobile: value.mobile };
};
var dockErrorStatus = (error) => {
  const message = errorMessage(error);
  if (/surface is idle|browser view changed|answer to its dialog/i.test(message)) return 409;
  if (/no browser scope|no longer exists|no longer open/i.test(message)) return 404;
  return 400;
};
var INSPECTOR_STATUS = Object.freeze({
  UNAVAILABLE: 409,
  AGENT_ACTIVE: 409,
  DIALOG_OPEN: 409,
  INVALID_REQUEST: 400,
  CAPTURE_GONE: 410,
  REQUEST_GONE: 410,
  EVALUATION_FAILED: 422,
  EVALUATION_TIMEOUT: 422,
  REQUEST_FAILED: 502,
  CAPTURE_FAILED: 502
});
var identityProperty = (value, name) => {
  const text2 = stringProperty(value, name);
  return text2 && text2.length <= 128 ? text2 : null;
};
var viewerOf = (request) => {
  const viewer = request.headers[SURFACE_VIEWER_HEADER];
  return typeof viewer === "string" && viewer.length > 0 && viewer.length <= 128 ? viewer : null;
};
var frameSeqOf = (request) => {
  const value = request.headers[SURFACE_FRAME_SEQ_HEADER];
  return typeof value === "string" && /^\d+$/.test(value) && Number.isSafeInteger(Number(value)) ? Number(value) : null;
};
var dockAccess = (request) => ({
  viewer: request.headers[SURFACE_VIEWER_CONTROLS_HEADER] === "1" ? viewerOf(request) : null,
  frameSeq: frameSeqOf(request)
});
var handleInspector = async (runtime, operation, request, url) => {
  if (operation === "events") {
    const captureId2 = url.searchParams.get("captureId");
    const after = queryInteger(url, "after", 0, Number.MAX_SAFE_INTEGER);
    if (request.method !== "GET" || !captureId2 || captureId2.length > 128 || after === null) return null;
    return runtime.inspectorEvents(captureId2, after);
  }
  if (request.method !== "POST") return null;
  const body = await readObjectBody(request);
  if (operation === "start") return runtime.inspectorStart();
  const captureId = identityProperty(body, "captureId");
  if (!captureId) return null;
  if (operation === "stop") {
    runtime.inspectorStop(captureId);
    return { ok: true };
  }
  if (operation === "clear") {
    if (body.scope !== "console" && body.scope !== "network") return null;
    runtime.inspectorClear(captureId, body.scope);
    return { ok: true };
  }
  if (operation === "evaluate") {
    if (typeof body.expression !== "string") return null;
    return runtime.inspectorEvaluate(captureId, body.expression);
  }
  const entryId = identityProperty(body, "entryId");
  if (!entryId || typeof body.includeBody !== "boolean") return null;
  return runtime.inspectorRequest(captureId, entryId, body.includeBody);
};
var createService = ({ runtime, token, port = 0, basicAuth = null }) => {
  if (!runtime?.perform || !runtime?.close) throw new Error("createService requires a browser runtime");
  if (typeof token !== "string" || token.length === 0) throw new Error("createService requires a bearer token");
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error("Service port must be from 0 to 65535");
  const activeRequests = /* @__PURE__ */ new Set();
  const status = createStatusSection({ runtime });
  let listening = false;
  let closePromise = null;
  const handle = async (request, response, signal) => {
    const url = new URL(request.url ?? "/", "http://127.0.0.1");
    if (basicAuth && request.method === "POST" && url.pathname.startsWith(BASIC_AUTH_PATH_PREFIX) && request.headers.origin === void 0) {
      const id = url.pathname.slice(BASIC_AUTH_PATH_PREFIX.length);
      const small = Number(request.headers["content-length"]) <= 8192;
      const origin = small && /^[\w-]{43}$/.test(id) ? basicAuth.accept(id, await readObjectBody(request)) : null;
      return origin ? json(response, 200, { ok: true, origin }) : text(response, 404, "Not found\n");
    }
    if (!authorized(request, token)) return text(response, 401, "Unauthorized\n");
    const locale = pickLocale(url.searchParams.get("locale"));
    if (request.method === "GET" && url.pathname === "/health") return json(response, 200, { ok: true });
    if (request.method === "POST" && url.pathname === BROWSER_PROVIDER_PATH) {
      const parsed = readBrowserProviderRequest(await readBody(request));
      if (!parsed) return text(response, 400, "Invalid browser provider request\n");
      try {
        const deadline = AbortSignal.timeout((parsed.action === "browser.open" ? BROWSER_PROVIDER_OPEN_TIMEOUT_MS : BROWSER_PROVIDER_ACTION_TIMEOUT_MS) - 2e3);
        const data = await runtime.perform(parsed.action, parsed.parameters, AbortSignal.any([signal, deadline]), parsed.context);
        return json(response, 200, { ok: true, data });
      } catch (error) {
        return json(response, 200, { ok: false, error: errorMessage(error) });
      }
    }
    if (request.method === "POST" && url.pathname === SESSION_EVENTS_PATH) {
      const parsed = readSessionEventRequest(await readBody(request));
      if (!parsed) return text(response, 400, "Invalid session event\n");
      const { type, session } = parsed.event;
      if (type === "session-archived" || type === "session-deleted") {
        for (const scope of runtime.state().scopes.filter((candidate) => candidate.sessionId === session.id)) {
          void runtime.closeScope(scope.id).catch(() => {
          });
        }
      }
      return json(response, 200, { ok: true });
    }
    if (request.method === "POST" && url.pathname === WAITS_START_PATH) {
      const parsed = readWaitStartRequest(await readBody(request));
      if (!parsed) return text(response, 400, "Invalid wait start request\n");
      return json(response, 200, startHandbackWait(runtime, parsed.wait));
    }
    if (request.method === "POST" && url.pathname === WAITS_CHECK_PATH) {
      const parsed = readWaitCheckRequest(await readBody(request));
      if (!parsed) return text(response, 400, "Invalid wait check request\n");
      return json(response, 200, { results: parsed.waits.map((wait2) => checkHandbackWait(runtime, wait2)) });
    }
    if (url.pathname === "/status" && request.method === "GET") {
      return json(response, 200, await status.view(url.searchParams.get("directory") || null, locale));
    }
    if (url.pathname === "/status" && request.method === "POST") {
      const id = stringProperty(await readObjectBody(request), "id");
      if (!id) return json(response, 400, { message: "The section sent no control id" });
      try {
        await status.act(id);
        return json(response, 200, { ok: true });
      } catch (error) {
        return json(response, 404, { message: errorMessage(error, locale).slice(0, 300) });
      }
    }
    const access = dockAccess(request);
    if (request.method === "GET" && url.pathname === "/browser/state") {
      return json(response, 200, runtime.state(access, { problems: url.searchParams.get("problems") === "1", locale }));
    }
    if (request.method === "POST" && url.pathname === "/browser/scope") {
      const body = await readObjectBody(request);
      const directory = stringProperty(body, "directory");
      const sessionId = stringProperty(body, "sessionId");
      const generation = generationProperty(body);
      if (!directory || directory.length > 4096 || !sessionId || sessionId.length > 256 || generation === null) {
        return text(response, 400, "directory, sessionId, and generation are required\n");
      }
      try {
        await runtime.openScope({ directory, sessionId }, generation, access);
        return json(response, 200, runtime.state(access, { locale }));
      } catch (error) {
        return json(response, dockErrorStatus(error), { ok: false, error: errorMessage(error, locale) });
      }
    }
    if (request.method === "POST" && url.pathname === "/browser/select") {
      const body = await readObjectBody(request);
      const id = stringProperty(body, "scopeId");
      const generation = generationProperty(body);
      if (!id || generation === null) return text(response, 400, "scopeId and generation are required\n");
      try {
        await runtime.selectScope(id, generation, access);
        return json(response, 200, runtime.state(access, { locale }));
      } catch (error) {
        return json(response, dockErrorStatus(error), { ok: false, error: errorMessage(error, locale) });
      }
    }
    if (request.method === "POST" && url.pathname === "/browser/navigate") {
      const body = await readObjectBody(request);
      const target = stringProperty(body, "url");
      const generation = generationProperty(body);
      if (!target || generation === null) return text(response, 400, "url and generation are required\n");
      try {
        await runtime.navigate(withScheme(target), generation, access);
        return json(response, 200, runtime.state(access, { locale }));
      } catch (error) {
        return json(response, dockErrorStatus(error), { ok: false, error: errorMessage(error, locale) });
      }
    }
    const historyCommands = ["/browser/back", "/browser/forward", "/browser/reload", "/browser/stop"];
    if (request.method === "POST" && historyCommands.includes(url.pathname)) {
      const body = await readObjectBody(request);
      const generation = generationProperty(body);
      if (generation === null) return text(response, 400, "generation is required\n");
      try {
        if (url.pathname === "/browser/back") await runtime.back(generation, access);
        else if (url.pathname === "/browser/forward") await runtime.forward(generation, access);
        else if (url.pathname === "/browser/stop") await runtime.stop(generation, access);
        else await runtime.reload(generation, access);
        return json(response, 200, runtime.state(access, { locale }));
      } catch (error) {
        return json(response, dockErrorStatus(error), { ok: false, error: errorMessage(error, locale) });
      }
    }
    const tabOperation = request.method === "POST" ? /^\/browser\/tabs\/(new|select|close)$/.exec(url.pathname)?.[1] : null;
    if (tabOperation) {
      const body = await readObjectBody(request);
      const generation = generationProperty(body);
      const tabId = stringProperty(body, "tabId");
      if (generation === null || tabOperation !== "new" && !tabId) {
        return text(response, 400, "generation is required, and tabId to select or close a tab\n");
      }
      try {
        if (tabOperation === "new") await runtime.newTab(generation, access);
        else if (tabOperation === "select") await runtime.selectTab(tabId, generation, access);
        else await runtime.closeTab(tabId, generation, access);
        return json(response, 200, runtime.state(access, { locale }));
      } catch (error) {
        return json(response, dockErrorStatus(error), { ok: false, error: errorMessage(error, locale) });
      }
    }
    if (request.method === "POST" && url.pathname === "/browser/viewer") {
      const body = await readObjectBody(request);
      const ratio = body?.devicePixelRatio;
      const theme = body?.theme === void 0 ? void 0 : readMenuTheme(body.theme);
      const validRatio = typeof ratio === "number" && Number.isFinite(ratio) && ratio >= 0.25 && ratio <= 8;
      if (ratio !== void 0 && !validRatio || theme === null || ratio === void 0 && theme === void 0) {
        return text(response, 400, "Send devicePixelRatio from 0.25 to 8, a host theme, or both\n");
      }
      if (theme) runtime.setViewerTheme({ ...theme, locale });
      if (validRatio) await runtime.setDevicePixelRatio(ratio);
      return json(response, 200, runtime.state());
    }
    if (request.method === "POST" && url.pathname === "/browser/viewport") {
      const body = await readObjectBody(request);
      const generation = generationProperty(body);
      const viewport = readViewportRequest(body);
      if (generation === null || !viewport) {
        return text(response, 400, `generation, mode, and mobile are required, and a fixed size needs width and height from 1 to ${MAX_VIEWPORT_DIMENSION}
`);
      }
      try {
        await runtime.setViewport(viewport, generation, access);
        return json(response, 200, runtime.state(access, { locale }));
      } catch (error) {
        return json(response, dockErrorStatus(error), { ok: false, error: errorMessage(error, locale) });
      }
    }
    if (request.method === "POST" && url.pathname === "/browser/type") {
      const body = await readBody(request);
      const parsed = readSurfaceInputBatch(body);
      const generation = parsed ? generationProperty(JSON.parse(body)) : null;
      if (!parsed?.events.length || generation === null || parsed.events.some((event) => event.type !== "text" && event.type !== "key")) {
        return text(response, 400, "generation and a batch of text and key events are required\n");
      }
      try {
        await runtime.typeText(parsed.events, generation, access);
        response.writeHead(204);
        return response.end();
      } catch (error) {
        return json(response, dockErrorStatus(error), { ok: false, error: errorMessage(error, locale) });
      }
    }
    if (request.method === "POST" && url.pathname === "/browser/devtools") {
      const body = await readObjectBody(request);
      const generation = generationProperty(body);
      if (typeof body?.open !== "boolean" || generation === null) return text(response, 400, "open and generation are required\n");
      try {
        await runtime.setDevTools(body.open, generation, access);
        return json(response, 200, runtime.state(access, { locale }));
      } catch (error) {
        return json(response, dockErrorStatus(error), { ok: false, error: errorMessage(error, locale) });
      }
    }
    if (request.method === "POST" && url.pathname === "/browser/dialog") {
      const body = await readObjectBody(request);
      const generation = generationProperty(body);
      const answer = body?.text === void 0 || typeof body.text === "string" ? body?.text : null;
      if (typeof body?.accept !== "boolean" || generation === null || answer === null) {
        return text(response, 400, "accept and generation are required, and text is a string\n");
      }
      try {
        await runtime.answerDialog(body.accept, answer, generation, access);
        return json(response, 200, runtime.state(access, { locale }));
      } catch (error) {
        return json(response, dockErrorStatus(error), { ok: false, error: errorMessage(error, locale) });
      }
    }
    if (request.method === "POST" && url.pathname === "/browser/select-compatibility") {
      const body = await readObjectBody(request);
      const generation = generationProperty(body);
      const enabled = body?.enabled === true || body?.enabled === false ? body.enabled : null;
      if (enabled === null || generation === null) {
        return text(response, 400, "enabled and generation are required\n");
      }
      try {
        await runtime.setNativeSelectCompatibility(enabled, generation, access);
        return json(response, 200, runtime.state(access, { locale }));
      } catch (error) {
        return json(response, dockErrorStatus(error), { ok: false, error: errorMessage(error, locale) });
      }
    }
    const inspectorOperation = /^\/inspector\/(start|events|clear|stop|evaluate|request)$/.exec(url.pathname)?.[1];
    if (inspectorOperation) {
      try {
        const result = await handleInspector(runtime, inspectorOperation, request, url);
        if (result === null) return json(response, 400, { ok: false, code: "INVALID_REQUEST", error: new InspectorError("INVALID_REQUEST").say(locale) });
        return json(response, 200, result);
      } catch (error) {
        if (!(error instanceof InspectorError)) throw error;
        return json(response, INSPECTOR_STATUS[error.code] ?? 400, { ok: false, code: error.code, error: error.say(locale) });
      }
    }
    if (request.method === "GET" && url.pathname === SURFACE_FRAME_PATH) {
      const after = queryInteger(url, "after", 0, Number.MAX_SAFE_INTEGER);
      const wait2 = queryInteger(url, "wait", 0, SURFACE_FRAME_WAIT_MS);
      if (after === null || wait2 === null) return text(response, 400, "Invalid frame query\n");
      const frame = await runtime.surfaceFrame({ after, wait: wait2, signal });
      if (!frame) {
        response.writeHead(204);
        return response.end();
      }
      const headers = {
        "content-type": frame.mime,
        "content-length": frame.bytes.length,
        [SURFACE_SEQ_HEADER]: String(frame.sequence),
        [SURFACE_WIDTH_HEADER]: String(frame.width),
        [SURFACE_HEIGHT_HEADER]: String(frame.height)
      };
      const title = surfaceTitleHeader(frame.title);
      if (title) headers[SURFACE_TITLE_HEADER] = title;
      if (runtime.agentActive) headers[SURFACE_AGENT_ACTIVE_HEADER] = "1";
      response.writeHead(200, headers);
      return response.end(frame.bytes);
    }
    if (request.method === "POST" && url.pathname === SURFACE_INPUT_PATH) {
      const parsed = readSurfaceInputBatch(await readBody(request));
      if (!parsed) return text(response, 400, "Invalid surface input batch\n");
      try {
        await runtime.surfaceInput(parsed.events, { viewer: viewerOf(request), frameSeq: access.frameSeq });
      } catch (error) {
        if (!/browser view changed/i.test(errorMessage(error))) throw error;
        response.writeHead(409);
        return response.end();
      }
      response.writeHead(204);
      return response.end();
    }
    if (request.method === "POST" && url.pathname === SURFACE_CONTROL_PATH) {
      const parsed = readSurfaceControlNotice(await readBody(request));
      if (!parsed) return text(response, 400, "Invalid surface control notice\n");
      await runtime.surfaceControl(parsed.controller, parsed.viewer ?? null);
      response.writeHead(204);
      return response.end();
    }
    if (request.method === "POST" && url.pathname === SURFACE_RESIZE_PATH) {
      const parsed = readSurfaceResizeRequest(await readBody(request));
      if (!parsed) return text(response, 400, "Invalid surface resize request\n");
      return json(response, 200, await runtime.surfaceResize(parsed));
    }
    if (request.method === "GET" && url.pathname === SURFACE_CLIPBOARD_PATH) {
      const copied = await runtime.surfaceClipboard();
      if (!copied) {
        response.writeHead(204);
        return response.end();
      }
      return json(response, 200, { text: copied });
    }
    return text(response, 404, "Not found\n");
  };
  const server = http2.createServer((request, response) => {
    const controller = new AbortController();
    activeRequests.add(controller);
    request.once("aborted", () => controller.abort(new DOMException("Request aborted", "AbortError")));
    response.once("close", () => {
      activeRequests.delete(controller);
      if (!response.writableEnded) controller.abort(new DOMException("Client disconnected", "AbortError"));
    });
    void handle(request, response, controller.signal).catch((error) => {
      activeRequests.delete(controller);
      if (!response.headersSent) json(response, 500, { ok: false, error: errorMessage(error) });
      else response.destroy();
    });
  });
  return {
    async listen() {
      if (listening) return this.address;
      await new Promise((resolve, reject2) => {
        server.once("error", reject2);
        server.listen(port, "127.0.0.1", resolve);
      });
      listening = true;
      return this.address;
    },
    get address() {
      const value = server.address();
      return value && typeof value === "object" ? { host: "127.0.0.1", port: value.port } : null;
    },
    close() {
      if (closePromise) return closePromise;
      closePromise = (async () => {
        for (const controller of activeRequests) {
          controller.abort(new DOMException("Service stopped", "AbortError"));
        }
        await runtime.close();
        if (listening) {
          const closed2 = new Promise((resolve) => server.close(resolve));
          server.closeAllConnections?.();
          await closed2;
        }
        listening = false;
      })();
      return closePromise;
    }
  };
};

// src/session-marks.js
var MARK = Object.freeze({ icon: "computer", tone: "info", text: "A browser is open for this chat" });
var REFUSED = /* @__PURE__ */ new Set([400, 403, 404]);
var createSessionMarks = ({ host }) => {
  const marked = /* @__PURE__ */ new Set();
  let wanted = /* @__PURE__ */ new Set();
  let refused = false;
  let queue = Promise.resolve();
  const reconcile = async () => {
    while (!refused) {
      const sessionId = [...wanted].find((id) => !marked.has(id)) ?? [...marked].find((id) => !wanted.has(id));
      if (!sessionId) return;
      const add = wanted.has(sessionId);
      try {
        await host.setMark({ sessionId }, add ? MARK : null);
      } catch (error) {
        if (REFUSED.has(error?.status)) refused = true;
        return;
      }
      if (add) marked.add(sessionId);
      else marked.delete(sessionId);
    }
  };
  return {
    sync(sessionIds) {
      wanted = new Set(sessionIds);
      queue = queue.then(reconcile);
      return queue;
    }
  };
};

// src/main.js
var readPort = (value) => {
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("OPENCHAMBER_SERVICE_PORT must be an integer from 1 to 65535");
  }
  return port;
};
var startService = async ({
  env = process.env,
  configPath,
  runtime
} = {}) => {
  const token = env.OPENCHAMBER_SERVICE_TOKEN;
  if (typeof token !== "string" || token.length === 0) {
    throw new Error("OPENCHAMBER_SERVICE_TOKEN is required");
  }
  const config = loadConfig({ entryUrl: import.meta.url, configPath });
  if (!runtime) await removeAbandonedProfiles();
  const devServers = config.discoverDevServers ? createDevServerScanner() : null;
  const marks = env[OPENCHAMBER_HOST_CALLBACK_URL_ENV] ? createSessionMarks({ host: createServiceHost({ env }) }) : null;
  const basicAuth = createBasicAuthStore({ entries: config.basicAuth, handover: config.basicAuthHandover });
  const nodePath = /^node(\.exe)?$/i.test(path4.basename(process.execPath)) ? process.execPath : "node";
  const authCommand = { nodePath, entryPath: fileURLToPath2(import.meta.url) };
  const browserRuntime = runtime ?? createBrowserManager({
    createRuntime: () => createBrowserRuntime({ ...config, devServers, basicAuth: basicAuth.enabled ? basicAuth.scope() : null, authCommand }),
    ...marks ? { onSessionsChanged: marks.sync } : {},
    ...config.idleMinutes ? { idleMs: config.idleMinutes * 6e4 } : {},
    ...config.maxScopes ? { maxScopes: config.maxScopes } : {}
  });
  const service = createService({
    runtime: browserRuntime,
    token,
    port: readPort(env.OPENCHAMBER_SERVICE_PORT),
    // The intake route exists only while the hand-over is on.
    basicAuth: config.basicAuthHandover ? basicAuth : null
  });
  const address = await service.listen();
  if (address) basicAuth.setIntakeBase(`http://${address.host}:${address.port}`);
  return service;
};
var samePath = (left, right) => {
  const real = (value) => {
    try {
      return fs6.realpathSync.native(value);
    } catch {
      return path4.resolve(value);
    }
  };
  const [a, b] = [real(left), real(right)];
  return process.platform === "win32" ? a.toLowerCase() === b.toLowerCase() : a === b;
};
var isMain = Boolean(process.argv[1]) && samePath(process.argv[1], fileURLToPath2(import.meta.url));
if (isMain && process.argv[2] === "basic-auth") {
  runBasicAuthCommand(process.argv.slice(3)).then((code) => {
    process.exitCode = code;
  });
} else if (isMain) {
  startService().then((service) => {
    let stopping = false;
    const stop = () => {
      if (stopping) return;
      stopping = true;
      void service.close().finally(() => process.exit(0));
    };
    process.once("SIGINT", stop);
    process.once("SIGTERM", stop);
  }).catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
export {
  createBrowserManager,
  createBrowserRuntime,
  createService,
  startService
};
