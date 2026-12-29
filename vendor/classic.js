/*!
MIT License

Copyright (c) 2026 falinc

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
(() => {
  var __defProp = Object.defineProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };

  // ../../work/legacy/engine/files.js
  var Directory = class _Directory {
    /** `entries`: an object or Map from file name to Uint8Array (copied). */
    constructor(entries = {}) {
      this.files = /* @__PURE__ */ new Map();
      const list = entries instanceof Map ? entries.entries() : Object.entries(entries);
      for (const [name, bytes] of list) this.write(name, bytes);
    }
    /** The file names in upper case, sorted. */
    names() {
      return [...this.files.keys()].sort();
    }
    has(name) {
      return this.files.has(name.toUpperCase());
    }
    /** The file's bytes (the stored array; callers copy before changing them), or null. */
    read(name) {
      return this.files.get(name.toUpperCase()) ?? null;
    }
    /** Store a copy of `bytes` as `name`, replacing a file of that name. */
    write(name, bytes) {
      this.files.set(name.toUpperCase(), new Uint8Array(bytes));
    }
    /** Delete a file; returns false when it does not exist. */
    remove(name) {
      return this.files.delete(name.toUpperCase());
    }
    /** An independent copy: every file's bytes are copied. */
    copy() {
      return new _Directory(this.files);
    }
  };
  var store = { game: null, save: null };
  function mount(gameFiles, saveFiles = null) {
    store.game = gameFiles instanceof Directory ? gameFiles : new Directory(gameFiles);
    store.save = saveFiles === null ? null : saveFiles instanceof Directory ? saveFiles : new Directory(saveFiles);
  }
  function save_dir() {
    if (store.save === null) {
      if (store.game === null) throw new Error("no game files mounted (files.mount)");
      store.save = store.game.copy();
    }
    return store.save;
  }
  function game_dir() {
    if (store.game === null) throw new Error("no game files mounted (files.mount)");
    return store.game;
  }

  // ../../work/legacy/engine/ops_flow.js
  var ops_flow_exports = {};
  __export(ops_flow_exports, {
    DEST_ADD: () => DEST_ADD,
    DEST_STORE: () => DEST_STORE,
    _handle_record: () => _handle_record,
    _make_dest: () => _make_dest,
    _nested: () => _nested,
    _offset: () => _offset,
    _operands: () => _operands,
    _out: () => _out,
    _push_dx: () => _push_dx,
    _rec_addr: () => _rec_addr,
    add_to: () => add_to,
    append_string: () => append_string,
    assign: () => assign,
    copy_string: () => copy_string,
    cstring: () => cstring,
    cursor: () => cursor,
    cursor_column: () => cursor_column,
    declare_array: () => declare_array,
    dest_add: () => dest_add,
    dest_store: () => dest_store,
    destination: () => destination,
    element: () => element,
    eval_loop: () => eval_loop,
    evaluate: () => evaluate,
    format_number: () => format_number,
    latin1: () => latin1,
    print_inline: () => print_inline,
    print_number: () => print_number,
    print_string: () => print_string,
    ret: () => ret,
    seed: () => seed,
    subtract_from: () => subtract_from,
    swap_buffers: () => swap_buffers,
    switch_dense: () => switch_dense,
    switch_sorted: () => switch_sorted,
    value_string: () => value_string
  });

  // ../../work/legacy/engine/errors.js
  var EngineError = class extends Error {
    constructor(message = "") {
      super(String(message));
      this.name = new.target.name;
    }
  };
  var NotImplementedError = class extends EngineError {
  };
  var KeyError = class extends EngineError {
  };
  var IndexError = class extends EngineError {
  };
  var RuntimeError = class extends EngineError {
  };
  var ZeroDivisionError = class extends EngineError {
  };
  var ValueError = class extends EngineError {
  };
  var EngineTypeError = class extends EngineError {
    constructor(message = "") {
      super(message);
      this.name = "TypeError";
    }
  };
  function floordiv(a, b) {
    if (b === 0) throw new ZeroDivisionError("division by zero");
    return Math.floor(a / b);
  }
  function floormod(a, b) {
    if (b === 0) throw new ZeroDivisionError("division by zero");
    const r = a % b;
    return r !== 0 && r < 0 !== b < 0 ? r + b : r;
  }
  function hex(v, width = 0) {
    if (v < 0) return "-" + (-v).toString(16).padStart(width - 1, "0");
    return v.toString(16).padStart(width, "0");
  }

  // ../../work/legacy/engine/memory.js
  var Memory = class _Memory {
    /** A copy of `image` (Uint8Array, ArrayBuffer or array of byte values). */
    constructor(image2) {
      if (image2 instanceof Uint8Array) this.m = image2.slice();
      else if (image2 instanceof ArrayBuffer) this.m = new Uint8Array(image2.slice(0));
      else this.m = Uint8Array.from(image2);
    }
    /** A Memory working on the bytes of `bytes` itself (no copy). */
    static wrap(bytes) {
      const mem = Object.create(_Memory.prototype);
      mem.m = bytes;
      return mem;
    }
    /** Position in this.m of linear address a, by the address rules above. */
    index(a) {
      const n = this.m.length;
      if (!Number.isInteger(a)) throw new EngineTypeError("memory address must be an integer, not " + typeof a);
      if (a >= 0 && a < n) return a;
      if (a < 0 && a >= -n) return a + n;
      throw new IndexError("memory address out of range");
    }
    // r8 / r16 read unsigned, s8 / s16 signed, w8 / w16 write; words are little-endian. The first
    // check of each is the fast path for an address inside the image.
    r8(a) {
      if (a >>> 0 === a && a < this.m.length) return this.m[a];
      return this.m[this.index(a)];
    }
    s8(a) {
      const v = this.r8(a);
      return v >= 128 ? v - 256 : v;
    }
    r16(a) {
      if (a >>> 0 === a && a + 1 < this.m.length) return this.m[a] | this.m[a + 1] << 8;
      return this.r8(a) | this.r8(a + 1) << 8;
    }
    s16(a) {
      const v = this.r16(a);
      return v >= 32768 ? v - 65536 : v;
    }
    w8(a, v) {
      if (a >>> 0 === a && a < this.m.length) this.m[a] = v & 255;
      else this.m[this.index(a)] = v & 255;
    }
    w16(a, v) {
      if (a >>> 0 === a && a + 1 < this.m.length) {
        this.m[a] = v & 255;
        this.m[a + 1] = v >> 8 & 255;
      } else {
        this.w8(a, v);
        this.w8(a + 1, v >> 8);
      }
    }
  };

  // ../../work/legacy/engine/vm.js
  var CS = 66560;
  var SKIP = /* @__PURE__ */ Symbol("SKIP");
  var VALUE_STACK = 4712;
  var ProgramExit = class extends EngineError {
  };
  var FatalError = class extends ProgramExit {
    constructor(code, text2 = null) {
      super(text2 || `fatal error 0x${hex(code)}`);
      this.code = code;
      this.text = text2;
    }
  };
  var OriginalCrash = class extends EngineError {
  };
  var EngineHang = class extends EngineError {
  };
  function s16(v) {
    v &= 65535;
    return v >= 32768 ? v - 65536 : v;
  }
  var VM = class {
    /** Interpreter state: memory, the current object (es, bp), script pointer (ds, si) and the
     * evaluator's registers (dx = value, cx = value so far, bx = value-stack pointer). */
    constructor(memory, es) {
      this.mem = memory;
      this.es = es;
      this.bp = 0;
      this.ds = 0;
      this.si = 0;
      this.dx = 0;
      this.cx = 0;
      this.bx = 4712;
      this.trace = null;
      this.object_gone = false;
      this.restart_pass = false;
      this.step_limit = null;
      this.interrupt_hook = null;
      this.interrupt_every = 5e3;
      this.last_mul_high = 0;
      this.last_add = 0;
      this.stdout = void 0;
      this.video = void 0;
      this.sound_log = void 0;
      this.keys = void 0;
      this.key_source = void 0;
      this.mouse = void 0;
      this.dos_files = void 0;
      this.pit_count = void 0;
      this.pit_source = void 0;
      this.joystick_bits = void 0;
      this.shift_flags = void 0;
      this.pointer_hide = void 0;
      this.pointer_show = void 0;
      this.machine = void 0;
    }
    // engine globals: cs:[off]
    g8(off) {
      return this.mem.r8(CS + off);
    }
    g16(off) {
      return this.mem.r16(CS + off);
    }
    sg8(off, v) {
      this.mem.w8(CS + off, v);
    }
    sg16(off, v) {
      this.mem.w16(CS + off, v);
    }
    // current object record: es:[bp + off], the offset wrapping inside the segment
    o_addr(off) {
      return this.es * 16 + (this.bp + off & 65535);
    }
    o8(off) {
      return this.mem.r8(this.o_addr(off));
    }
    os8(off) {
      return this.mem.s8(this.o_addr(off));
    }
    o16(off) {
      return this.mem.r16(this.o_addr(off));
    }
    so8(off, v) {
      this.mem.w8(this.o_addr(off), v);
    }
    so16(off, v) {
      this.mem.w16(this.o_addr(off), v);
    }
    // script stream: ds:si, si advancing past each value read
    lin() {
      return this.ds * 16 + this.si;
    }
    fetch8() {
      const v = this.mem.r8(this.lin());
      this.si = this.si + 1 & 65535;
      return v;
    }
    fetchs8() {
      const v = this.fetch8();
      return v >= 128 ? v - 256 : v;
    }
    fetch16() {
      const v = this.mem.r16(this.lin());
      this.si = this.si + 2 & 65535;
      return v;
    }
    fetchs16() {
      return s16(this.fetch16());
    }
    // per-object call stack: its pointer is the record's word -0xa; a push lowers it by 2 and
    // writes the value at es:[bp + pointer]
    push_return(value) {
      const di = this.o16(-10) - 2 & 65535;
      this.so16(-10, di);
      this.mem.w16(this.es * 16 + (this.bp + di & 65535), value);
    }
    // interpreter loop (code 0x1649)
    run_script() {
      let steps = 0;
      for (; ; ) {
        steps += 1;
        if (this.step_limit && steps > this.step_limit) {
          throw new RuntimeError(`script run exceeded ${this.step_limit} statements at ${hex(this.ds, 4)}:${hex(this.si, 4)}`);
        }
        if (this.interrupt_hook !== null && steps % this.interrupt_every === 0) this.interrupt_hook();
        const op = this.fetch8();
        if (this.trace !== null) this.trace.push([this.bp, this.lin() - 1, op]);
        const h = STATEMENTS[op];
        if (h == null) {
          throw new NotImplementedError(`statement 0x${hex(op, 2)} at ${hex(this.ds, 4)}:${hex(this.si - 1 & 65535, 4)}`);
        }
        this.bx = op * 2;
        if (h(this) === SKIP) return;
      }
    }
    // expression evaluator (code 0x573a / 0x573d / 0x573f)
    /** Entry 0x573a: reset the value stack, CX = DX, evaluate one item; result in DX. */
    evaluate() {
      this.bx = VALUE_STACK;
      return this.eval_next();
    }
    /** Entry 0x5732: evaluate one item with DX preserved; the result goes to CX. */
    evaluate_keep() {
      const saved = this.dx;
      const r = this.evaluate();
      this.cx = this.dx;
      this.dx = saved;
      return r;
    }
    // value stack: cs:[bx], growing down from 0x1268
    push(v) {
      this.bx = this.bx - 2 & 65535;
      this.sg16(this.bx, v);
    }
    pop() {
      const v = this.g16(this.bx);
      this.bx = this.bx + 2 & 65535;
      return v;
    }
    /** Entry 0x573d: CX = DX, then evaluate one item. */
    eval_next() {
      this.cx = this.dx;
      return this.eval_item();
    }
    /** Entry 0x573f: read an expression code and run its handler. */
    eval_item() {
      const code = this.fetch8();
      const h = EXPRESSIONS[code];
      if (h == null) {
        throw new NotImplementedError(`expression code 0x${hex(code, 2)} at ${hex(this.ds, 4)}:${hex(this.si - 1 & 65535, 4)}`);
      }
      return h(this);
    }
  };
  var STATEMENTS = new Array(256).fill(void 0);
  var EXPRESSIONS = new Array(256).fill(void 0);
  function statement(...codes) {
    return function reg(fn) {
      for (const c of codes) STATEMENTS[c] = fn;
      return fn;
    };
  }
  function expression(...codes) {
    return function reg(fn) {
      for (const c of codes) EXPRESSIONS[c] = fn;
      return fn;
    };
  }
  var LOADED_MODULES = [];
  var MODULE_TABLE = /* @__PURE__ */ new Map();
  function register_module(name, namespace) {
    if (!MODULE_TABLE.has(name)) LOADED_MODULES.push(name);
    MODULE_TABLE.set(name, namespace);
  }
  function require_module(name) {
    const ns = MODULE_TABLE.get(name);
    if (ns === void 0) throw new NotImplementedError(`module ${name} is not loaded`);
    return ns;
  }
  function far(mem, a) {
    return [mem.r16(a + 2), mem.r16(a)];
  }
  function script_pass(vm) {
    let bx = vm.g16(897);
    for (; ; ) {
      vm.object_gone = vm.restart_pass = false;
      vm.bp = vm.mem.r16(CS + (bx + vm.g16(1097) & 65535));
      object_turn(vm);
      if (vm.restart_pass) {
        bx = 0;
        continue;
      }
      bx = vm.mem.r16(CS + (vm.g16(897) + vm.g16(1097) + 4 & 65535));
      vm.sg16(897, bx);
      if (bx === 0) return;
    }
  }
  function turn_ended(vm) {
    return vm.object_gone || vm.restart_pass;
  }
  function _side_script(vm, header_off) {
    const [seg, off] = far(vm.mem, vm.o_addr(-20));
    const rel = vm.mem.r16(seg * 16 + off + header_off);
    if (rel === 0) return false;
    vm.ds = seg;
    vm.si = off + header_off + rel & 65535;
    vm.sg16(1233, vm.o16(-10));
    vm.run_script();
    if (!turn_ended(vm)) vm.so16(-10, vm.g16(1233));
    return true;
  }
  function save_position(vm) {
    for (let k = 0; k < 4; k++) vm.sg16(1143 + 2 * k, vm.o16(2 * k));
  }
  function move_attached(vm) {
    const dx = vm.o16(0) - vm.g16(1143) & 65535;
    const dy = vm.o16(2) - vm.g16(1145) & 65535;
    const dz = vm.o16(4) - vm.g16(1147) & 65535;
    if (!(dx || dy || dz)) return;
    const seg = vm.g16(1121);
    let di = vm.o16(-24);
    const d = [dx, dy, dz];
    while (di) {
      const a = seg * 16 + di;
      if (vm.mem.r8(a) === 0) vm.mem.w8(a, 2);
      for (let k = 0; k < 3; k++) vm.mem.w16(a + 22 + 2 * k, vm.mem.r16(a + 22 + 2 * k) + d[k]);
      di = vm.mem.r16(a + 4);
    }
  }
  function object_turn(vm) {
    vm.sg8(1295, 0);
    vm.sg8(1174, 0);
    const flags = vm.o8(-36);
    if (flags & 128 && !(flags & 2)) {
      const [seg2, off2] = far(vm.mem, vm.o_addr(-20));
      if (vm.mem.r16(seg2 * 16 + off2 + 10)) {
        save_position(vm);
        _side_script(vm, 10);
        if (turn_ended(vm)) return;
        move_attached(vm);
      }
    }
    const active = vm.os8(-4);
    if (active === 0) return;
    if (active < 0) vm.so8(-4, 1);
    vm.so8(-1, vm.o8(-1) - 1);
    if (vm.o8(-1) !== 0) return;
    save_position(vm);
    [vm.ds, vm.si] = far(vm.mem, vm.o_addr(-8));
    vm.sg8(1174, vm.g8(1174) + 1);
    vm.run_script();
    if (turn_ended(vm)) return;
    vm.so16(-8, vm.si);
    const [seg, off] = far(vm.mem, vm.o_addr(-20));
    if (vm.mem.r16(seg * 16 + off + 6)) {
      vm.sg8(1174, 0);
      _side_script(vm, 6);
      if (turn_ended(vm)) return;
    }
    move_attached(vm);
    vm.so8(-1, vm.o8(-2));
  }

  // ../../work/legacy/engine/ops_flow.js
  var DEST_STORE = new Array(256).fill(void 0);
  var DEST_ADD = new Array(256).fill(void 0);
  function dest_store(...codes) {
    return function reg(fn) {
      for (const c of codes) {
        DEST_STORE[c] = fn;
        expression(c + 170)(fn);
      }
      return fn;
    };
  }
  function dest_add(...codes) {
    return function reg(fn) {
      for (const c of codes) {
        DEST_ADD[c] = fn;
        if (c + 230 <= 254) expression(c + 230)(fn);
      }
      return fn;
    };
  }
  statement(
    0,
    1,
    2,
    3,
    4,
    11,
    12,
    13,
    14,
    15,
    16,
    34,
    35,
    54,
    55,
    139,
    178,
    179,
    180,
    181
  )((vm) => void 0);
  function _offset(vm, size) {
    if (size === 1) return vm.fetchs8();
    const v = vm.fetchs16();
    if (size === 3) vm.fetch8();
    return v;
  }
  function _call(size) {
    return function h(vm) {
      const off = _offset(vm, size);
      vm.push_return(vm.si);
      vm.si = vm.si + off & 65535;
    };
  }
  function _jump(size) {
    return function h(vm) {
      const off = _offset(vm, size);
      vm.si = vm.si + off & 65535;
    };
  }
  for (const [op, size] of [[5, 1], [6, 2], [7, 3]]) statement(op)(_call(size));
  for (const [op, size] of [[8, 1], [9, 2], [10, 3]]) statement(op)(_jump(size));
  function ret(vm) {
    const sp = vm.o16(-10);
    if (vm.g8(1174) === 0 && s16(sp) >= s16(vm.g16(1233))) return SKIP;
    vm.si = vm.mem.r16(vm.es * 16 + (vm.bp + sp & 65535));
    if (sp === vm.o16(-12)) vm.so16(-12, 0);
    vm.so16(-10, sp + 2);
  }
  statement(17)(ret);
  var _CONDITIONS = [
    [18, (vm) => vm.dx === 0],
    [21, (vm) => vm.dx !== 0],
    [24, (vm) => vm.dx === vm.cx],
    [27, (vm) => vm.dx !== vm.cx]
  ];
  function _branch(test, size) {
    return function h(vm) {
      const off = _offset(vm, size);
      if (test(vm)) vm.si = vm.si + off & 65535;
    };
  }
  for (const [base, test] of _CONDITIONS) {
    [1, 2, 3].forEach((size, k) => statement(base + k)(_branch(test, size)));
  }
  function swap_buffers(vm, a = 1235, b = 1239) {
    const x = vm.g16(a), y = vm.g16(b);
    vm.sg16(a, y);
    vm.sg16(b, x);
  }
  function cstring(vm, lin) {
    let n = 0;
    while (vm.mem.r8(lin + n)) n += 1;
    if (lin >= 0) return vm.mem.m.slice(lin, lin + n);
    const out = new Uint8Array(n);
    for (let k = 0; k < n; k++) out[k] = vm.mem.r8(lin + k);
    return out;
  }
  function copy_string(vm, src_lin, dst_lin) {
    let k = 0;
    for (; ; ) {
      const c = vm.mem.r8(src_lin + k);
      vm.mem.w8(dst_lin + k, c);
      k += 1;
      if (c === 0) return;
    }
  }
  function append_string(vm, src_lin, dst_lin) {
    while (vm.mem.r8(dst_lin)) dst_lin += 1;
    copy_string(vm, src_lin, dst_lin);
  }
  function value_string(vm) {
    return CS + vm.g16(1239);
  }
  function _rec_addr(vm, base, off) {
    return vm.es * 16 + (base + off & 65535);
  }
  function _handle_record(vm, h) {
    return vm.g16(vm.g16(1097) + vm.o16(h) & 65535);
  }
  function element(vm, base, n, kind) {
    const dims = vm.mem.r8(_rec_addr(vm, base, n - 1));
    vm.last_mul_high = 0;
    let off;
    if (kind === "byte") {
      off = n + vm.dx;
    } else if (kind === "word") {
      off = n + 2 * vm.dx;
    } else {
      const prod = vm.mem.r8(_rec_addr(vm, base, n - 2)) * vm.dx;
      vm.last_mul_high = Math.floor(prod / 65536);
      off = n + prod;
      vm.sg16(913, n);
    }
    for (let k = 1; k <= dims; k++) {
      const prod = vm.pop() * vm.mem.r16(_rec_addr(vm, base, n - 2 - 2 * k));
      vm.last_mul_high = Math.floor(prod / 65536);
      off += prod;
    }
    off &= 65535;
    if (dims) vm.sg16(905, off);
    return off;
  }
  function _operands(vm, group) {
    if (group === "own16") return [vm.bp, vm.fetch16()];
    if (group === "own8") return [vm.bp, vm.fetch8()];
    if (group === "sel") return [vm.g16(1139), vm.fetch16()];
    if (group === "handle") {
      const h = vm.fetch16();
      return [_handle_record(vm, h), vm.fetch16()];
    }
    if (group === "handle_array") {
      const a = vm.fetch16();
      const h = vm.fetch16();
      return [_handle_record(vm, h), a];
    }
    throw new Error(`unknown operand group ${group}`);
  }
  function _make_dest(group, kind, indexed, add, absolute = false) {
    return function h(vm) {
      let [base, off] = _operands(vm, group);
      if (indexed) {
        off = element(vm, base, off, kind);
        vm.dx = vm.pop();
      }
      const a = absolute ? vm.es * 16 + (off & 65535) : _rec_addr(vm, base, off);
      if (kind === "byte") {
        if (add) {
          const v = vm.mem.r8(a) + vm.dx & 255;
          vm.mem.w8(a, v);
          vm.last_add = v;
        } else {
          vm.mem.w8(a, vm.dx);
        }
      } else if (kind === "word") {
        if (add) {
          const v = vm.mem.r16(a) + vm.dx & 65535;
          vm.mem.w16(a, v);
          vm.last_add = v;
        } else {
          vm.mem.w16(a, vm.dx);
        }
      } else if (add) {
        append_string(vm, value_string(vm), a);
        vm.last_add = 1;
      } else {
        copy_string(vm, value_string(vm), a);
      }
    };
  }
  var _GROUPS = [["own16", 6], ["own8", 18], ["sel", 30]];
  var _SIX = [
    ["byte", false, 0],
    ["word", false, 2],
    ["string", false, 4],
    ["string", true, 6],
    ["byte", true, 8],
    ["word", true, 10]
  ];
  for (const [group, first] of _GROUPS) {
    for (const [kind, indexed, k] of _SIX) {
      dest_store(first + k)(_make_dest(group, kind, indexed, false));
      const quirk = (group === "own16" || group === "own8") && kind === "string";
      dest_add(first + k)(_make_dest(group, kind, indexed, true, quirk));
    }
  }
  for (const [code, kind] of [[42, "byte"], [44, "word"], [46, "string"]]) {
    dest_store(code)(_make_dest("handle", kind, false, false));
    dest_add(code)(_make_dest("handle", kind, false, true));
  }
  for (const [code, kind] of [[48, "string"], [50, "byte"], [52, "word"]]) {
    dest_store(code)(_make_dest("handle_array", kind, true, false));
    dest_add(code)(_make_dest("handle_array", kind, true, true));
  }
  function _push_dx(vm) {
    vm.push(vm.dx);
  }
  dest_store(54)(_push_dx);
  DEST_ADD[54] = _push_dx;
  function eval_loop(vm) {
    for (; ; ) {
      if (vm.eval_item() === SKIP) return void 0;
    }
  }
  function _nested(table) {
    return function h(vm) {
      vm.bx = VALUE_STACK;
      vm.push(vm.dx);
      eval_loop(vm);
      let code = vm.fetch8();
      code = code >= 128 ? code - 256 : code;
      const fn = table[code & 255];
      if (fn === void 0) throw new KeyError(code & 255);
      return fn(vm);
    };
  }
  DEST_STORE[56] = _nested(DEST_STORE);
  DEST_ADD[56] = _nested(DEST_ADD);
  expression(56 + 170)(DEST_STORE[56]);
  DEST_STORE[58] = DEST_ADD[58] = (vm) => SKIP;
  expression(58 + 170)(DEST_STORE[58]);
  function destination(vm, table) {
    swap_buffers(vm);
    vm.bx = VALUE_STACK;
    const code = vm.fetch8();
    const h = table[code];
    if (h === void 0) throw new NotImplementedError(`destination code 0x${hex(code, 2)}`);
    return h(vm);
  }
  function assign(vm) {
    if (vm.evaluate() === SKIP) return void 0;
    destination(vm, DEST_STORE);
  }
  statement(30)(assign);
  function evaluate(vm) {
    vm.bx = VALUE_STACK;
    return vm.eval_next();
  }
  statement(31)(evaluate);
  function add_to(vm) {
    if (vm.evaluate() === SKIP) return void 0;
    destination(vm, DEST_ADD);
  }
  statement(32)(add_to);
  function subtract_from(vm) {
    if (vm.evaluate() === SKIP) return void 0;
    vm.dx = -vm.dx & 65535;
    destination(vm, DEST_ADD);
  }
  statement(33)(subtract_from);
  function latin1(bytes) {
    let s = "";
    for (let k = 0; k < bytes.length; k++) s += String.fromCharCode(bytes[k]);
    return s;
  }
  function _out(vm, text2) {
    vm.sg8(1057, 0);
    vm.stdout = (vm.stdout ?? "") + latin1(text2);
  }
  function format_number(vm, value, di) {
    vm.sg16(911, 0);
    const out = [];
    let dx = value & 65535;
    if (dx & 32768) {
      out.push(45);
      dx = -dx & 65535;
    }
    for (let k = 0; k < 5; k++) {
      const step = vm.g16(7172 + 2 * k);
      let digit = 48;
      for (; ; ) {
        dx = dx - step & 65535;
        if (dx & 32768) {
          dx = dx + step & 65535;
          break;
        }
        digit += 1;
      }
      digit &= 255;
      if (digit === 48) {
        if (vm.g16(911) === 0 && k !== 4) continue;
      } else {
        vm.sg16(911, 1);
      }
      out.push(digit);
    }
    out.push(0);
    for (let k = 0; k < out.length; k++) vm.sg8(di + k & 65535, out[k]);
    return Uint8Array.from(out.slice(0, -1));
  }
  function print_number(vm) {
    vm.sg8(1057, 0);
    if (vm.evaluate() === SKIP) return void 0;
    _out(vm, format_number(vm, vm.dx, vm.g16(1235)));
  }
  statement(36)(print_number);
  function print_inline(vm) {
    for (; ; ) {
      vm.sg8(1057, 0);
      const c = vm.fetch8();
      if (c === 0) return;
      _out(vm, [c]);
    }
  }
  statement(37)(print_inline);
  function print_string(vm) {
    vm.sg8(1057, 0);
    if (vm.evaluate() === SKIP) return void 0;
    _out(vm, cstring(vm, CS + vm.g16(1235)));
  }
  statement(38)(print_string);
  function cursor(vm) {
    vm.sg8(1057, 0);
    if (vm.evaluate() === SKIP) return void 0;
    vm.evaluate_keep();
    vm.sg8(1079, vm.dx);
    vm.sg8(1080, vm.cx);
  }
  statement(39)(cursor);
  function cursor_column(vm) {
    vm.sg8(1057, 0);
    if (vm.evaluate() === SKIP) return void 0;
    vm.sg8(1079, vm.dx);
  }
  statement(40)(cursor_column);
  function declare_array(vm) {
    const n = vm.fetch16();
    const dims = vm.fetch8();
    const size = vm.fetch8();
    vm.so8(n - 1, dims);
    vm.so8(n - 2, size);
    for (let k = 1; k <= dims; k++) vm.so16(n - 2 - 2 * k, vm.fetch16());
  }
  statement(41)(declare_array);
  function seed(vm) {
    if (vm.eval_item() === SKIP) return void 0;
    vm.sg16(1225, vm.dx ? vm.dx : vm.mem.r16(1132));
  }
  statement(42)(seed);
  function _loop(size) {
    return function h(vm) {
      const p = vm.si;
      vm.sg16(1231, p);
      const off = _offset(vm, size);
      vm.dx = 65535;
      vm.last_add = 0;
      if (destination(vm, DEST_ADD) === SKIP) return void 0;
      if (vm.last_add !== 0) vm.si = p + size + off & 65535;
    };
  }
  for (const [op, size] of [[43, 1], [44, 2], [45, 3]]) statement(op)(_loop(size));
  function switch_sorted(vm) {
    if (vm.evaluate() === SKIP) return void 0;
    const v = s16(vm.dx);
    const n = vm.fetch8();
    vm.si = vm.si + 1 & 65534;
    const end = vm.si + 4 * (n + 1) & 65535;
    for (let k = 0; k < n + 1; k++) {
      const key2 = vm.fetchs16();
      const off = vm.fetchs16();
      if (v === key2) {
        vm.si = vm.si + off & 65535;
        return void 0;
      }
      if (v < key2) break;
    }
    vm.si = end;
    return void 0;
  }
  statement(46)(switch_sorted);
  function switch_dense(vm) {
    const cx = vm.cx;
    if (vm.evaluate() === SKIP) return void 0;
    const n = vm.fetch8();
    if (vm.si & 1) vm.si = vm.si + 1 & 65535;
    const at_bias = vm.si;
    const i = vm.dx + vm.mem.r16(vm.ds * 16 + at_bias) & 65535;
    vm.cx = cx;
    if (i & 32768 || i > n) {
      vm.dx = i;
      vm.si = at_bias + 4 + 2 * n & 65535;
      return void 0;
    }
    vm.dx = 2 * i & 65535;
    const entry = at_bias + 2 + vm.dx & 65535;
    vm.si = entry + vm.mem.r16(vm.ds * 16 + entry) + 2 & 65535;
  }
  statement(47)(switch_dense);
  register_module("ops_flow", ops_flow_exports);

  // ../../work/legacy/engine/ops_expr.js
  var ops_expr_exports = {};
  __export(ops_expr_exports, {
    _compare: () => _compare,
    _cur: () => _cur,
    _handle_ops: () => _handle_ops,
    _handle_rec: () => _handle_rec,
    _idiv: () => _idiv,
    _load_group: () => _load_group,
    _pop_string: () => _pop_string,
    _push_string: () => _push_string,
    _string_right: () => _string_right,
    _to_buffer: () => _to_buffer,
    char_to_string: () => char_to_string,
    concat: () => concat,
    cpu_speed: () => cpu_speed,
    display: () => display,
    drive: () => drive,
    file_exists: () => file_exists,
    hardware: () => hardware,
    hashed: () => hashed,
    imm16: () => imm16,
    imm8: () => imm8,
    indexed_store: () => indexed_store,
    joystick: () => joystick,
    key: () => key,
    language: () => language,
    lcg: () => lcg,
    left: () => left,
    literal: () => literal,
    mid: () => mid,
    pop_left: () => pop_left,
    pop_secondary: () => pop_secondary,
    push: () => push,
    random: () => random,
    receive: () => receive,
    right: () => right,
    set_dx_s8: () => set_dx_s8,
    shift_flags: () => shift_flags,
    sx8: () => sx8,
    system_info: () => system_info,
    u16: () => u16,
    val: () => val,
    wait_key: () => wait_key
  });
  function u16(v) {
    return v & 65535;
  }
  function sx8(v) {
    v &= 255;
    return v >= 128 ? v - 256 : v;
  }
  function set_dx_s8(vm, b) {
    vm.dx = u16(sx8(b));
  }
  function imm8(vm) {
    vm.dx = u16(vm.fetchs8());
  }
  expression(0)(imm8);
  function imm16(vm) {
    vm.dx = vm.fetch16();
  }
  expression(2)(imm16);
  function _to_buffer(vm, text2) {
    const lin = CS + vm.g16(1235);
    for (let k = 0; k < text2.length; k++) vm.mem.w8(lin + k, text2[k]);
    vm.mem.w8(lin + text2.length, 0);
  }
  function literal(vm) {
    const start = vm.lin();
    const text2 = cstring(vm, start);
    vm.si = u16(vm.si + text2.length + 1);
    _to_buffer(vm, text2);
  }
  expression(4)(literal);
  function _load_group(first, operands, record_of) {
    function base_off(vm) {
      const [a, b] = operands(vm);
      return record_of(vm, a, b);
    }
    function byte(vm) {
      const [base, off] = base_off(vm);
      set_dx_s8(vm, vm.mem.r8(vm.es * 16 + u16(base + off)));
    }
    function word(vm) {
      const [base, off] = base_off(vm);
      vm.dx = vm.mem.r16(vm.es * 16 + u16(base + off));
    }
    function string(vm) {
      const [base, off] = base_off(vm);
      _to_buffer(vm, cstring(vm, vm.es * 16 + u16(base + off)));
    }
    function string_el(vm) {
      const [base, off] = base_off(vm);
      const keep_bx = first === 6 || first === 18;
      const bx = vm.bx;
      const el = element(vm, base, off, "string");
      if (keep_bx) vm.bx = bx;
      vm.dx = vm.last_mul_high;
      _to_buffer(vm, cstring(vm, vm.es * 16 + u16(base + el)));
    }
    function byte_el(vm) {
      const [base, off] = base_off(vm);
      const el = element(vm, base, off, "byte");
      set_dx_s8(vm, vm.mem.r8(vm.es * 16 + u16(base + el)));
    }
    function word_el(vm) {
      const [base, off] = base_off(vm);
      const el = element(vm, base, off, "word");
      vm.dx = vm.mem.r16(vm.es * 16 + u16(base + el));
    }
    [byte, word, string, string_el, byte_el, word_el].forEach((fn, k) => expression(first + 2 * k)(fn));
  }
  _load_group(6, (vm) => [vm.fetch16(), null], (vm, a, b) => [vm.bp, a]);
  _load_group(18, (vm) => [vm.fetch8(), null], (vm, a, b) => [vm.bp, a]);
  _load_group(30, (vm) => [vm.fetch16(), null], (vm, a, b) => [vm.g16(1139), a]);
  function _handle_ops(vm) {
    const h = vm.fetch16();
    return [h, vm.fetch16()];
  }
  function _handle_rec(vm, h, field) {
    return [_handle_record(vm, h), field];
  }
  function _make(kind) {
    return function fn(vm) {
      const [h, field] = _handle_ops(vm);
      const a = vm.es * 16 + u16(_handle_record(vm, h) + field);
      if (kind === "byte") set_dx_s8(vm, vm.mem.r8(a));
      else if (kind === "word") vm.dx = vm.mem.r16(a);
      else _to_buffer(vm, cstring(vm, a));
    };
  }
  for (const [code, kind] of [[42, "byte"], [44, "word"], [46, "string"]]) expression(code)(_make(kind));
  function _make_arr(kind) {
    return function fn(vm) {
      const arr = vm.fetch16();
      const h = vm.fetch16();
      const base = _handle_record(vm, h);
      const el = element(vm, base, arr, kind);
      const a = vm.es * 16 + u16(base + el);
      if (kind === "byte") {
        set_dx_s8(vm, vm.mem.r8(a));
      } else if (kind === "word") {
        vm.dx = vm.mem.r16(a);
      } else {
        vm.dx = vm.last_mul_high;
        _to_buffer(vm, cstring(vm, a));
      }
    };
  }
  for (const [code, kind] of [[48, "string"], [50, "byte"], [52, "word"]]) expression(code)(_make_arr(kind));
  function pop_left(vm) {
    vm.dx = vm.cx;
    vm.cx = vm.pop();
  }
  expression(54)(pop_left);
  expression(56)((vm) => eval_loop(vm));
  expression(58, 228)((vm) => SKIP);
  function push(vm) {
    vm.push(vm.dx);
  }
  expression(64, 224)(push);
  function indexed_store(vm) {
    vm.bx = VALUE_STACK;
    vm.push(vm.dx);
    eval_loop(vm);
    const code = vm.fetch8();
    const fn = DEST_STORE[code];
    if (fn === void 0) throw new KeyError(code);
    return fn(vm);
  }
  expression(226)(indexed_store);
  function _binary(combine) {
    return function fn(vm) {
      if (vm.eval_next() === SKIP) return void 0;
      combine(vm);
    };
  }
  function _cmp(test) {
    return function c(vm) {
      vm.dx = test(s16(vm.cx), s16(vm.dx)) ? 65535 : 0;
    };
  }
  function _sub(vm) {
    vm.cx = u16(vm.cx - vm.dx);
    vm.dx = vm.cx;
  }
  function _idiv(dividend, divisor) {
    for (; ; ) {
      const n = dividend >= 2147483648 ? dividend - 4294967296 : dividend;
      let q = Math.floor(Math.abs(n) / Math.abs(divisor));
      if (n < 0 !== divisor < 0) q = -q;
      if (q >= -32768 && q <= 32767) return [q, n - q * divisor];
      dividend = Math.floor(dividend / 4);
    }
  }
  function _divide(vm, want) {
    const left2 = s16(vm.cx), right2 = s16(vm.dx);
    vm.cx = right2 ? u16(right2) : 1;
    const [q, r] = _idiv(left2 >>> 0, s16(vm.cx));
    vm.dx = u16(want === "mod" ? r : q);
  }
  function _imul(vm) {
    vm.dx = u16(s16(vm.dx) * s16(vm.cx));
  }
  for (const [code, fn] of [
    [66, (vm) => {
      vm.dx = vm.dx & vm.cx;
    }],
    [68, (vm) => {
      vm.dx = vm.dx | vm.cx;
    }],
    [70, (vm) => {
      vm.dx = vm.dx ^ vm.cx;
    }],
    [72, (vm) => {
      vm.dx = u16(~(vm.dx ^ vm.cx));
    }],
    [74, _cmp((a, b) => a === b)],
    [76, _cmp((a, b) => a !== b)],
    [78, _cmp((a, b) => a <= b)],
    [80, _cmp((a, b) => a >= b)],
    [82, _cmp((a, b) => a < b)],
    [84, _cmp((a, b) => a > b)],
    [86, (vm) => {
      vm.dx = u16(vm.dx + vm.cx);
    }],
    [88, _sub],
    [90, (vm) => _divide(vm, "mod")],
    [92, (vm) => _divide(vm, "div")],
    [94, _imul]
  ]) {
    expression(code)(_binary(fn));
  }
  expression(96)((vm) => {
    vm.dx = u16(-vm.dx);
  });
  expression(98)((vm) => {
    vm.dx = vm.dx !== 32768 ? u16(Math.abs(s16(vm.dx))) : 32768;
  });
  expression(102)((vm) => {
    vm.dx = vm.dx === 0 ? 0 : vm.dx & 32768 ? 65535 : 1;
  });
  expression(104)((vm) => {
    vm.dx = u16(~vm.dx);
  });
  expression(108)((vm) => void 0);
  expression(166)((vm) => {
    vm.dx = 0;
  });
  function lcg(v) {
    return u16(v * 31415 + 63617);
  }
  function random(vm) {
    const s = lcg(vm.g16(1225));
    vm.sg16(1225, s);
    vm.dx = Math.floor(s * vm.dx / 65536);
  }
  expression(100)(random);
  function hashed(vm) {
    let s = vm.pop();
    s = (s >> 6 | s << 10) & 65535;
    vm.dx = Math.floor(lcg(s) * vm.dx / 65536);
  }
  expression(112)(hashed);
  function key(vm) {
    vm.dx = vm.g8(1673);
  }
  expression(106)(key);
  function joystick(vm) {
    if (vm.g8(1306)) {
      vm.dx = 0;
      return;
    }
    const stick_present = (vm.dx & 255) === 0 ? vm.g8(23406) : vm.g8(23407);
    if (stick_present) {
      vm.dx = vm.joystick_bits !== void 0 ? vm.joystick_bits(vm.dx & 255) : 0;
      return;
    }
    if (vm.dx !== 0) {
      vm.dx = 110;
      return;
    }
    let bits = 0;
    for (const [flag, bit] of [[1798, 1], [1797, 2], [1796, 4], [1795, 8], [1794, 128], [1793, 128]]) {
      if (vm.g8(flag)) bits |= bit;
    }
    vm.dx = bits;
  }
  expression(110)(joystick);
  function receive(vm) {
    let rd = vm.o16(-30);
    if (rd === vm.o16(-28)) {
      vm.dx = 65535;
      return;
    }
    const seg = vm.mem.r16(vm.o_addr(-20) + 2), off = vm.mem.r16(vm.o_addr(-20));
    const size = vm.mem.r16(seg * 16 + off + 22);
    vm.dx = vm.mem.r16(vm.es * 16 + u16(vm.bp + rd));
    rd = u16(rd + 2);
    if (s16(rd) >= -52) rd = u16(rd - size);
    vm.so16(-30, rd);
    if (rd === vm.o16(-28)) vm.so8(-36, vm.o8(-36) & 127);
  }
  expression(114)(receive);
  function shift_flags(vm) {
    vm.dx = vm.shift_flags ?? 13;
  }
  expression(116)(shift_flags);
  function system_info(vm) {
    const sel = vm.dx;
    if (sel === 0) {
      vm.dx = u16(vm.g16(1035) + (vm.g16(1033) >> 4) - (vm.g16(1089) + (vm.g16(1087) >> 4)) >> 6);
    } else if (sel === 1) {
      vm.dx = u16(vm.g16(1113) + (vm.g16(1111) >> 4) - vm.g16(1105) - (vm.g16(1103) >> 4) >> 6);
    } else if (sel === 2) {
      vm.dx = u16(vm.g16(1091) - vm.g16(1093));
    } else if (sel === 3) {
      vm.dx = u16(vm.g16(1105) - vm.g16(1107));
    } else {
      vm.dx = 32767;
    }
  }
  expression(118)(system_info);
  var _DISPLAY_INDEX = /* @__PURE__ */ new Map([[2, 0], [128, 1], [3, 2], [5, 4]]);
  function display(vm) {
    vm.dx = 2e3 + (_DISPLAY_INDEX.get(vm.g16(36)) ?? 0);
  }
  expression(120)(display);
  function wait_key(vm) {
    vm.dx = vm.g8(1673);
  }
  expression(122)(wait_key);
  function drive(vm) {
    vm.dx = 67;
  }
  expression(160)(drive);
  function language(vm) {
    vm.dx = vm.g8(1332);
  }
  expression(162)(language);
  function cpu_speed(vm) {
    const v = vm.g16(1304);
    const d = vm.g16(36);
    vm.dx = d === 2 || d === 128 ? v : Math.floor(u16(v * 2) / 3);
  }
  expression(164)(cpu_speed);
  function hardware(vm) {
    vm.dx = vm.g16(1302);
  }
  expression(168)(hardware);
  function _cur(vm) {
    return CS + vm.g16(1235);
  }
  function _push_string(vm, text2) {
    vm.bx = u16(vm.bx - (text2.length + 1));
    for (let k = 0; k < text2.length; k++) vm.sg8(u16(vm.bx + k), text2[k]);
    vm.sg8(u16(vm.bx + text2.length), 0);
  }
  function _pop_string(vm) {
    const out = [];
    for (; ; ) {
      const c = vm.g8(vm.bx);
      vm.bx = u16(vm.bx + 1);
      if (c === 0) return Uint8Array.from(out);
      out.push(c);
    }
  }
  expression(150)((vm) => _push_string(vm, cstring(vm, _cur(vm))));
  function left(vm) {
    _to_buffer(vm, _pop_string(vm));
    vm.mem.w8(_cur(vm) + (vm.dx & 255), 0);
    vm.bx = vm.dx & 255;
  }
  expression(124)(left);
  function right(vm) {
    const s = _pop_string(vm);
    const n = s16(vm.dx);
    _to_buffer(vm, n >= s.length ? s : s.subarray(Math.min(s.length - n, s.length)));
  }
  expression(126)(right);
  function mid(vm) {
    const start = vm.pop();
    const s = _pop_string(vm);
    _to_buffer(vm, s);
    const lin = _cur(vm);
    const ch = start < s.length ? s[start] : 0;
    vm.mem.w8(lin, ch);
    if (ch !== 0 && s16(vm.dx) <= 1) vm.mem.w8(lin + 1, 0);
    vm.dx = u16(vm.dx - 2);
  }
  expression(128)(mid);
  expression(130)((vm) => {
    vm.dx = cstring(vm, _cur(vm)).length;
  });
  expression(132)((vm) => {
    vm.dx = vm.mem.r8(_cur(vm));
  });
  expression(134)((vm) => format_number(vm, vm.dx, vm.g16(1235)));
  function _string_right(vm) {
    swap_buffers(vm, 1235, 1237);
    return vm.eval_item();
  }
  function concat(vm) {
    if (_string_right(vm) === SKIP) return void 0;
    append_string(vm, _cur(vm), CS + vm.g16(1237));
    swap_buffers(vm, 1235, 1237);
  }
  expression(136)(concat);
  function _compare(vm) {
    const a = cstring(vm, CS + vm.g16(1237));
    const b = cstring(vm, _cur(vm));
    for (let k = 0; k < a.length; k++) {
      const ca = a[k];
      const cb = k < b.length ? b[k] : 0;
      if (ca !== cb) return sx8(ca) - sx8(cb);
    }
    return 0;
  }
  function _string_cmp(test) {
    return function fn(vm) {
      if (_string_right(vm) === SKIP) return void 0;
      vm.dx = test(_compare(vm)) ? 65535 : 0;
    };
  }
  for (const [code, test] of [
    [138, (r) => r === 0],
    [140, (r) => r !== 0],
    [142, (r) => r <= 0],
    [144, (r) => r >= 0],
    [146, (r) => r < 0],
    [148, (r) => r > 0]
  ]) {
    expression(code)(_string_cmp(test));
  }
  function pop_secondary(vm) {
    swap_buffers(vm, 1235, 1237);
    const s = _pop_string(vm);
    const lin = CS + vm.g16(1237);
    for (let k = 0; k < s.length; k++) vm.mem.w8(lin + k, s[k]);
    vm.mem.w8(lin + s.length, 0);
  }
  expression(152)(pop_secondary);
  function val(vm) {
    const s = cstring(vm, _cur(vm));
    const neg = s.length > 0 && s[0] === 45;
    let v = 0;
    for (let k = neg ? 1 : 0; k < s.length; k++) {
      const c = s[k];
      if (!(c >= 48 && c <= 57)) break;
      v = u16(v * 10 + c - 48);
    }
    vm.dx = neg ? u16(-v) : v;
    vm.cx = neg ? 1 : 0;
  }
  expression(154)(val);
  function file_exists(vm) {
    const ops_io = require_module("ops_io");
    const [found] = ops_io._find(vm, _cur(vm));
    vm.dx = found ? 65535 : 0;
  }
  expression(156)(file_exists);
  function char_to_string(vm) {
    _to_buffer(vm, [vm.dx & 255]);
  }
  expression(158)(char_to_string);
  register_module("ops_expr", ops_expr_exports);

  // ../../work/legacy/engine/ops_objects.js
  var ops_objects_exports = {};
  __export(ops_objects_exports, {
    BUILTIN_DIRECTIONS: () => BUILTIN_DIRECTIONS,
    RESULTS: () => RESULTS,
    _dot: () => _dot,
    class_ptr: () => class_ptr,
    copy5: () => copy5,
    copy_bytes: () => copy_bytes,
    deactivate_self: () => deactivate_self,
    direction_table: () => direction_table,
    first_result: () => first_result,
    flush_messages: () => flush_messages,
    frame_ticks: () => frame_ticks,
    move_by_velocity: () => move_by_velocity,
    next_result: () => next_result,
    previous_result: () => previous_result,
    rec16: () => rec16,
    rec8: () => rec8,
    record_of_handle: () => record_of_handle,
    redraw_group: () => redraw_group,
    refuse_messages: () => refuse_messages,
    resume: () => resume,
    return_and_yield: () => return_and_yield,
    send: () => send,
    set_48d: () => set_48d,
    set_box: () => set_box,
    set_direction: () => set_direction,
    set_rec16: () => set_rec16,
    set_rec8: () => set_rec8,
    set_shape: () => set_shape,
    set_view: () => set_view,
    skip_table: () => skip_table,
    sx8: () => sx82,
    u16: () => u162
  });
  function u162(v) {
    return v & 65535;
  }
  function sx82(v) {
    v &= 255;
    return v >= 128 ? v - 256 : v;
  }
  function record_of_handle(vm, h) {
    return vm.g16(u162(vm.g16(1097) + h));
  }
  function class_ptr(vm, rec = null) {
    const a = rec == null ? vm.o_addr(-20) : vm.es * 16 + u162(rec - 20);
    return vm.mem.r16(a + 2) * 16 + vm.mem.r16(a);
  }
  function rec8(vm, rec, off) {
    return vm.mem.r8(vm.es * 16 + u162(rec + off));
  }
  function rec16(vm, rec, off) {
    return vm.mem.r16(vm.es * 16 + u162(rec + off));
  }
  function set_rec8(vm, rec, off, v) {
    vm.mem.w8(vm.es * 16 + u162(rec + off), v);
  }
  function set_rec16(vm, rec, off, v) {
    vm.mem.w16(vm.es * 16 + u162(rec + off), v);
  }
  function _interrupt_call(size) {
    return function h(vm) {
      const off = _offset(vm, size);
      const after = vm.si;
      const target = u162(after + off);
      if (vm.g8(1174)) {
        if (vm.o16(-12) === 0) {
          const sp = u162(vm.o16(-10) - 2);
          vm.so16(-10, sp);
          vm.mem.w16(vm.o_addr(sp), after);
          vm.so16(-12, sp);
        } else {
          vm.so16(-10, vm.o16(-12));
        }
        vm.si = target;
        return void 0;
      }
      if (vm.o16(-12) === 0) {
        const di = u162(vm.g16(1233) - 2);
        vm.sg16(1233, di);
        vm.so16(-12, di);
        vm.mem.w16(vm.o_addr(di), vm.o16(-8));
      } else {
        vm.sg16(1233, vm.o16(-12));
      }
      vm.so16(-8, target);
      vm.so8(-4, 1);
      vm.so8(-1, 1);
      return void 0;
    };
  }
  for (const [op, size] of [[48, 1], [49, 2], [50, 3]]) statement(op)(_interrupt_call(size));
  function resume(vm) {
    const m = vm.o16(-12);
    if (m === 0) return ret(vm);
    vm.so16(-12, 0);
    if (vm.g8(1174)) {
      vm.si = vm.mem.r16(vm.o_addr(m));
      vm.so16(-10, u162(m + 2));
    } else {
      vm.so16(-8, vm.mem.r16(vm.o_addr(m)));
      vm.sg16(1233, u162(m + 2));
    }
  }
  statement(51)(resume);
  function set_48d(vm) {
    if (vm.evaluate() === SKIP) return void 0;
    vm.sg16(1165, vm.dx);
  }
  statement(52)(set_48d);
  function _set_active(value) {
    return function h(vm) {
      if (vm.evaluate() === SKIP) return void 0;
      if (!(vm.dx & 32768)) set_rec8(vm, record_of_handle(vm, vm.dx), -4, value);
    };
  }
  statement(53)(_set_active(0));
  statement(62)(_set_active(1));
  statement(58)((vm) => {
    vm.sg8(1204, 0);
  });
  statement(59)((vm) => void 0);
  function deactivate_self(vm) {
    vm.so8(-4, 0);
    if (vm.g8(1174)) return SKIP;
  }
  statement(63)(deactivate_self);
  statement(66)((vm) => SKIP);
  function return_and_yield(vm) {
    if (vm.g8(1174)) ret(vm);
    return SKIP;
  }
  statement(67)(return_and_yield);
  function set_view(vm) {
    vm.so16(-22, vm.fetch16());
  }
  statement(71)(set_view);
  function _position(add) {
    return function h(vm) {
      for (const off of [0, 2, 4]) {
        if (vm.evaluate() === SKIP) return void 0;
        vm.so16(off, add ? u162(vm.o16(off) + vm.dx) : vm.dx);
      }
    };
  }
  statement(76)(_position(false));
  statement(77)(_position(true));
  function set_box(vm) {
    if (vm.evaluate() === SKIP) return void 0;
    vm.so16(-26, vm.dx);
  }
  statement(81)(set_box);
  statement(82)((vm) => {
    vm.so16(-26, 65535);
  });
  var RESULTS = 2410;
  function first_result(vm) {
    vm.sg16(1273, RESULTS);
    return next_result(vm);
  }
  function next_result(vm) {
    vm.dx = vm.g16(vm.g16(1273));
    if (!(vm.dx & 32768)) vm.sg16(1273, vm.g16(1273) + 2);
    return destination(vm, DEST_STORE);
  }
  statement(87)(next_result);
  statement(96)(first_result);
  function previous_result(vm) {
    if (vm.g16(1273) === RESULTS) {
      vm.dx = 65535;
    } else {
      vm.sg16(1273, vm.g16(1273) - 2);
      vm.dx = vm.g16(vm.g16(1273));
    }
    return destination(vm, DEST_STORE);
  }
  statement(88)(previous_result);
  statement(103)((vm) => {
    vm.sg8(1295, 1);
  });
  function send(vm) {
    const n = vm.fetch8() + 1;
    if (vm.evaluate() === SKIP) return void 0;
    const h = vm.dx;
    const rec = h !== 65535 ? record_of_handle(vm, h) : 0;
    function discard(k) {
      for (let i = 0; i < k; i++) {
        if (vm.evaluate() === SKIP) return;
      }
    }
    if (h === 65535 || rec === 0 || rec8(vm, rec, -36) & 1) {
      discard(n);
      vm.cx = 0;
      return void 0;
    }
    let w = rec16(vm, rec, -28);
    const size = vm.mem.r16(class_ptr(vm, rec) + 22);
    for (let k = 0; k < n; k++) {
      if (vm.evaluate() === SKIP) return void 0;
      vm.sg16(915, w);
      const pos = w;
      w = u162(w + 2);
      if (s16(w) >= -52) w = u162(w - size);
      if (w === rec16(vm, rec, -30)) {
        set_rec16(vm, rec, -28, w);
        discard(n - k - 1);
        vm.cx = 0;
        return void 0;
      }
      set_rec16(vm, rec, pos, vm.dx);
    }
    set_rec16(vm, rec, -28, w);
    set_rec8(vm, rec, -36, rec8(vm, rec, -36) | 128);
    vm.cx = 0;
  }
  statement(97)(send);
  statement(98)((vm) => {
    vm.so8(-36, vm.o8(-36) & 254);
  });
  function refuse_messages(vm) {
    vm.so8(-36, vm.o8(-36) | 1);
    vm.so16(-30, vm.o16(-28));
    vm.so8(-36, vm.o8(-36) & 127);
  }
  statement(99)(refuse_messages);
  statement(100)((vm) => {
    vm.so8(-36, vm.o8(-36) & 253);
  });
  statement(101)((vm) => {
    vm.so8(-36, vm.o8(-36) | 2);
  });
  function flush_messages(vm) {
    vm.so16(-30, vm.o16(-28));
    vm.so8(-36, vm.o8(-36) & 127);
  }
  statement(102)(flush_messages);
  function frame_ticks(vm) {
    if (vm.evaluate() === SKIP) return void 0;
    vm.sg8(1298, vm.dx);
  }
  statement(106)(frame_ticks);
  function copy_bytes(vm) {
    const dest = vm.fetch16();
    const count = vm.fetch16();
    for (let k = 0; k < count - 1; k++) vm.so8(u162(dest + k), vm.fetch8());
  }
  statement(111)(copy_bytes);
  function redraw_group(vm) {
    if (vm.evaluate() === SKIP) return void 0;
    vm.so16(-42, vm.dx);
  }
  statement(131)(redraw_group);
  var BUILTIN_DIRECTIONS = 22010;
  function direction_table(vm) {
    const t = vm.o16(-32);
    return t ? class_ptr(vm) + t : 66560 + BUILTIN_DIRECTIONS;
  }
  function set_direction(vm) {
    if (vm.evaluate() === SKIP) return void 0;
    const entry = direction_table(vm) + 1 + 3 * vm.dx;
    for (let k = 0; k < 3; k++) vm.so8(9 + k, vm.mem.r8(entry + k));
  }
  statement(95)(set_direction);
  function skip_table(vm) {
    const n = vm.fetch8();
    vm.si = u162(vm.si + 3 * n + 3);
  }
  statement(137)(skip_table);
  statement(138)((vm) => {
    vm.so16(-32, vm.fetch16());
  });
  function _dot(vm, entry, d) {
    let acc = 0;
    const a0 = sx82(vm.mem.r8(entry));
    let dx = a0 < 0 ? 65535 : 0;
    for (let k = 0; k < 3; k++) {
      const a = sx82(vm.mem.r8(entry + k));
      if (a) {
        const p = a * d[k];
        dx = Math.floor(p / 65536) & 65535;
        acc = acc + p >>> 0;
      }
    }
    vm.sg16(937, acc & 65535);
    vm.sg16(939, acc >>> 16);
    return [acc, dx];
  }
  function _towards(nearest_max) {
    return function h(vm) {
      if (vm.evaluate() === SKIP) return void 0;
      if (vm.dx === 65535) return void 0;
      const t = record_of_handle(vm, vm.dx);
      const d = [0, 2, 4].map((off) => s16(rec16(vm, t, off) - vm.o16(off)));
      d.forEach((v, k) => vm.sg16(1253 + 2 * k, v));
      const table = direction_table(vm);
      const seg_base = vm.o16(-32) ? vm.mem.r16(vm.o_addr(-20) + 2) * 16 : 66560;
      let cx = vm.mem.r8(table) + 1;
      vm.so8(8, cx);
      let best = nearest_max ? 2147483648 : 2147483647;
      vm.sg16(941, best & 65535);
      vm.sg16(943, best >>> 16);
      let entry = table + 1;
      const signed = (v) => v | 0;
      while (cx) {
        let value;
        [value, vm.dx] = _dot(vm, entry, d);
        const better = nearest_max ? signed(value) > signed(best) : signed(value) < signed(best);
        if (better) {
          best = value;
          vm.sg16(941, value & 65535);
          vm.sg16(943, value >>> 16);
          vm.sg16(919, cx);
          vm.sg16(917, entry - seg_base & 65535);
        }
        entry += 3;
        cx -= 1;
      }
      vm.cx = vm.g16(919);
      vm.so8(8, vm.o8(8) - (vm.cx & 255));
      const chosen = seg_base + vm.g16(917);
      for (let j = 0; j < 3; j++) vm.so8(9 + j, vm.mem.r8(chosen + j));
    };
  }
  statement(140)(_towards(true));
  statement(141)(_towards(false));
  function move_by_velocity(vm) {
    [0, 2, 4].forEach((off, k) => vm.so16(off, u162(vm.o16(off) + sx82(vm.o8(9 + k)))));
  }
  statement(144)(move_by_velocity);
  function copy5(vm) {
    const off = vm.fetch16();
    for (let k = 0; k < 5; k++) vm.so8(u162(off + k), vm.fetch8());
  }
  statement(145)(copy5);
  statement(146)((vm) => {
    vm.so16(-34, vm.fetch16());
  });
  statement(153)((vm) => {
    vm.so8(-3, vm.o8(-3) ^ 1);
  });
  statement(154)((vm) => {
    vm.so8(-3, 1);
  });
  statement(155)((vm) => {
    vm.so8(-3, 0);
  });
  statement(159)((vm) => {
    vm.so8(-37, 0);
  });
  statement(160)((vm) => {
    vm.so8(-37, 255);
  });
  function set_shape(vm) {
    if (vm.evaluate() === SKIP) return void 0;
    vm.so16(-26, vm.dx);
  }
  statement(173)(set_shape);
  register_module("ops_objects", ops_objects_exports);

  // ../../work/legacy/engine/ops_life.js
  var ops_life_exports = {};
  __export(ops_life_exports, {
    CGA_TYPES: () => CGA_TYPES,
    DOS: () => DOS,
    Dos: () => Dos,
    DosFile: () => DosFile,
    LEVEL_FILE: () => LEVEL_FILE,
    STRING_BUFFERS: () => STRING_BUFFERS,
    TURN_OVER: () => TURN_OVER,
    _bits_reader: () => _bits_reader,
    _convert_planar: () => _convert_planar,
    _convert_sprite: () => _convert_sprite,
    _destroy_statement: () => _destroy_statement,
    _end_turn: () => _end_turn,
    _load_level_body: () => _load_level_body,
    box_entry: () => box_entry,
    change_level: () => change_level,
    class_far: () => class_far,
    convert_graphics: () => convert_graphics,
    convert_sounds: () => convert_sounds,
    copy_bytes: () => copy_bytes2,
    create: () => create,
    create_at_hotspot: () => create_at_hotspot,
    create_object: () => create_object,
    decompress: () => decompress,
    destroy: () => destroy,
    destroy_now: () => destroy_now,
    destroy_object: () => destroy_object,
    destroy_self: () => destroy_self,
    far_add: () => far_add,
    find_class: () => find_class,
    hotspot: () => hotspot,
    init_display_pool: () => init_display_pool,
    init_object_table: () => init_object_table,
    init_record: () => init_record,
    load: () => load,
    load_body: () => load_body,
    load_class: () => load_class,
    load_level: () => load_level,
    move_paragraphs: () => move_paragraphs,
    open_file: () => open_file,
    r16: () => r16,
    r8: () => r8,
    read_file: () => read_file,
    read_plain: () => read_plain,
    register_class: () => register_class,
    remove_from_view: () => remove_from_view,
    remove_object_nodes: () => remove_object_nodes,
    spawn: () => spawn,
    sx8: () => sx83,
    u16: () => u163,
    unload: () => unload,
    unload_class: () => unload_class,
    w16: () => w16,
    w8: () => w8
  });
  function u163(v) {
    return v & 65535;
  }
  function sx83(v) {
    v &= 255;
    return v >= 128 ? v - 256 : v;
  }
  var TURN_OVER = "turn over";
  var STRING_BUFFERS = [129, 385, 641];
  function r8(vm, seg, off) {
    return vm.mem.r8(seg * 16 + u163(off));
  }
  function r16(vm, seg, off) {
    return vm.mem.r16(seg * 16 + u163(off));
  }
  function w8(vm, seg, off, v) {
    vm.mem.w8(seg * 16 + u163(off), v);
  }
  function w16(vm, seg, off, v) {
    vm.mem.w16(seg * 16 + u163(off), v);
  }
  function far_add(seg, off, lo, hi) {
    let off2 = off + lo;
    if (off2 > 65535) hi += 1;
    off2 &= 65535;
    hi &= 65535;
    const para = ((hi & 255) << 8 | hi >> 8) << 4 & 65535;
    return [u163(seg + para + (off2 >> 4)), off2 & 15];
  }
  function copy_bytes2(vm, dst, src, n) {
    const m = vm.mem.m;
    m.copyWithin(dst, src, src + n);
  }
  var Dos = class {
    /** `root`: a files.Directory, or null for the mounted game directory (files.game_dir()). */
    constructor(root = null) {
      this.root = root;
      this.cwd = [];
    }
    _directory() {
      return this.root ?? game_dir();
    }
    /** The path below the root names a directory (only the root itself is one). */
    _isdir(parts) {
      return parts.length === 0;
    }
    _resolve(name, want_dir) {
      name = name.replaceAll("/", "\\");
      if (name.length > 1 && name[1] === ":") name = name.slice(2);
      const parts = name.startsWith("\\") ? [] : [...this.cwd];
      for (const comp of name.split("\\")) {
        if (comp === "" || comp === ".") continue;
        if (comp === "..") {
          if (parts.length) parts.pop();
          continue;
        }
        const names = this._isdir(parts) ? this._directory().names() : [];
        const upper = comp.toUpperCase();
        const match = names.filter((f) => f.toUpperCase() === upper);
        if (!match.length) return null;
        parts.push(match[0]);
      }
      if (want_dir !== this._isdir(parts)) return null;
      return parts;
    }
    /** int 21h AH=3Bh; returns false (carry set) when the directory does not exist. */
    chdir(name) {
      const parts = this._resolve(name, true);
      if (parts === null) return false;
      this.cwd = parts;
      return true;
    }
    /** int 21h AH=3Dh; an open file object, or null (error 2, file not found). */
    open(name) {
      const parts = this._resolve(name, false);
      if (parts === null) return null;
      return new DosFile(this._directory().read(parts[parts.length - 1]));
    }
  };
  Dos.HANDLE = 5;
  var DosFile = class {
    constructor(data) {
      this.data = data;
      this.pos = 0;
    }
    /** int 21h AH=3Fh: read up to n bytes to seg:off (linear); returns the count. */
    read(vm, seg, off, n) {
      const chunk = this.data.subarray(this.pos, this.pos + n);
      this.pos += chunk.length;
      const a = seg * 16 + off;
      vm.mem.m.set(chunk, a);
      return chunk.length;
    }
  };
  var DOS = new Dos();
  function open_file(vm, name) {
    const f = DOS.open(name);
    if (f === null) {
      vm.sg16(1077, 2);
      throw new FatalError(1);
    }
    vm.sg16(1077, Dos.HANDLE);
    return f;
  }
  function find_class(vm, cid) {
    let di = vm.g16(1081);
    const end = u163(vm.g16(1093) * 4 + di);
    for (; ; ) {
      const off = vm.g16(di), seg = vm.g16(u163(di + 2));
      di = u163(di + 4);
      if (di > end) return null;
      const v = r16(vm, seg, off);
      if (cid > v) continue;
      return cid === v ? [seg, off, di] : null;
    }
  }
  function class_far(vm, rec) {
    return [r16(vm, vm.es, rec - 18), r16(vm, vm.es, rec - 20)];
  }
  function create_object(vm, seg, off) {
    const table = vm.g16(1097);
    const cur = vm.g16(897);
    const after = vm.g16(u163(cur + table + 4));
    vm.cx = after;
    const h = vm.g16(1109);
    vm.sg16(u163(cur + table + 4), h);
    vm.sg16(1109, vm.g16(u163(h + table + 4)));
    vm.sg16(u163(h + table + 4), after);
    vm.sg16(1107, vm.g16(1107) + 1);
    if (s16(vm.g16(1107)) > s16(vm.g16(1105))) throw new FatalError(5);
    vm.sg16(901, h);
    return init_record(vm, seg, off);
  }
  function init_record(vm, seg, off) {
    const cls = (k2) => r16(vm, seg, off + k2);
    const table = vm.g16(1097);
    const top = u163(vm.g16(1103) + cls(18));
    vm.sg16(907, top);
    const rec = u163(top + cls(22) + 52);
    const h = vm.g16(901);
    vm.sg16(u163(table + h), rec);
    vm.sg16(909, rec);
    const nvars = cls(20);
    const end = u163(rec + nvars);
    vm.sg16(1103, end);
    if (u163((end >> 4) + 1 + vm.g16(1101)) >= vm.g16(1113)) throw new FatalError(12);
    const es = vm.es;
    if (nvars & 1) throw new RuntimeError("odd variable size: the original's clearing loop never ends");
    let k = nvars;
    for (; ; ) {
      w16(vm, es, k + rec - 2, 0);
      k = u163(k - 2);
      if (k === 0) break;
    }
    const w = (o, v) => w16(vm, es, rec + o, v);
    const b = (o, v) => w8(vm, es, rec + o, v);
    const sp = u163(vm.g16(907) - rec);
    w(-10, sp);
    w(-28, sp);
    w(-30, sp);
    w(-8, off + 2 + cls(2));
    w(-6, seg);
    w(-16, cls(0));
    w(-20, 0);
    w(-18, seg);
    b(-46, r8(vm, seg, off + 5));
    b(-2, 1);
    b(-1, 1);
    b(-4, 255);
    w(-26, 65535);
    w(-14, h);
    b(-36, 2);
    w(-24, 0);
    w(-12, 0);
    w(-34, 0);
    w(-32, 0);
    b(-3, 0);
    b(-37, 0);
    b(-38, 255);
    b(-42, 0);
    b(-40, 0);
    b(-44, 0);
    b(-45, 0);
    b(-47, 0);
    w(-50, 0);
    w(-52, 0);
    b(-48, 0);
    return rec;
  }
  function spawn(vm) {
    vm.cx = u163(vm.g16(1093) * 4 + vm.g16(1081));
    const found = find_class(vm, vm.fetch16());
    if (found === null) {
      vm.dx = 65535;
      return destination(vm, DEST_STORE);
    }
    const [seg, off] = found;
    const nu = create_object(vm, seg, off);
    vm.dx = vm.g16(901);
    const es = vm.es, cur = vm.bp;
    for (const k of [0, 2, 4]) w16(vm, es, nu + k, vm.o16(k));
    for (const k of [9, 10, 11]) w8(vm, es, nu + k, vm.o8(k));
    w16(vm, es, nu - 40, vm.o16(-14));
    for (const [k, g] of [[0, 1253], [2, 1255], [4, 1257]]) {
      w16(vm, es, nu + k, r16(vm, es, nu + k) + vm.g16(g));
    }
    w16(vm, es, nu - 22, r16(vm, es, cur - 22));
    w16(vm, es, nu - 34, r16(vm, es, cur - 34));
    w16(vm, es, nu - 42, r16(vm, es, nu - 14));
    return destination(vm, DEST_STORE);
  }
  function create(vm) {
    for (const g of [1253, 1255, 1257]) vm.sg16(g, 0);
    return spawn(vm);
  }
  statement(64)(create);
  function box_entry(vm, index) {
    let [seg, off] = class_far(vm, vm.bp);
    [seg, off] = far_add(seg, off, r16(vm, seg, off + 14), r16(vm, seg, off + 16));
    [seg, off] = far_add(seg, off, r16(vm, seg, off + 6), r16(vm, seg, off + 8));
    return [seg, u163(off + r16(vm, seg, u163(index * 2) + off))];
  }
  function hotspot(vm) {
    if (vm.evaluate() === SKIP) return [58, vm.bx, vm.cx];
    const [seg, si] = box_entry(vm, vm.dx);
    const kind = r8(vm, seg, si);
    let x, y, z;
    if (kind === 0) {
      const b = [];
      for (let k = 0; k < 6; k++) b.push(sx83(r8(vm, seg, si + 4 + k)));
      [x, y, z] = [0, 1, 2].map((k) => b[k] + (b[k + 3] >> 1));
    } else if (kind === 1) {
      const w = [];
      for (let k = 0; k < 6; k++) w.push(s16(r16(vm, seg, si + 4 + 2 * k)));
      [x, y, z] = [0, 1, 2].map((k) => w[k] + (w[k + 3] >> 1));
    } else if (kind < 128) {
      [x, y, z] = [0, 1, 2].map((k) => r16(vm, seg, si + 2 + 2 * k));
    } else {
      throw new FatalError(20);
    }
    if (sx83(vm.o8(-46)) >= 21 && vm.o8(-3)) x = -x;
    return [u163(x), u163(y), u163(z)];
  }
  function create_at_hotspot(vm) {
    const r = hotspot(vm);
    [1253, 1255, 1257].forEach((g, k) => vm.sg16(g, r[k]));
    return spawn(vm);
  }
  statement(60)(create_at_hotspot);
  function remove_from_view(vm, ds, node) {
    const view = r16(vm, ds, node + 2);
    const main = vm.g16(1139);
    const head = r16(vm, vm.es, main + view + 2);
    if (head === node) {
      w16(vm, vm.es, main + view + 2, r16(vm, ds, node + 6));
      return;
    }
    let si = head;
    for (let i = 0; i < 65536; i++) {
      if (r16(vm, ds, si + 6) === node) {
        w16(vm, ds, si + 6, r16(vm, ds, node + 6));
        return;
      }
      si = r16(vm, ds, si + 6);
    }
    throw new RuntimeError("node not in its view list: the original loops forever");
  }
  function remove_object_nodes(vm, rec) {
    const ds = vm.g16(1121);
    let di = r16(vm, vm.es, rec - 24);
    while (di) {
      const nxt = r16(vm, ds, di + 4);
      if (vm.g8(1136) === 0 && r8(vm, ds, di) < 128) {
        w8(vm, ds, di, 1);
        w16(vm, vm.es, rec - 24, nxt);
      } else {
        w16(vm, vm.es, rec - 24, nxt);
        w16(vm, ds, di + 4, vm.g16(1123));
        vm.sg16(1123, di);
        remove_from_view(vm, ds, di);
      }
      di = r16(vm, vm.es, rec - 24);
    }
    vm.sg8(1136, 0);
  }
  function destroy_object(vm, h) {
    const table = vm.g16(1097);
    const rec = vm.g16(u163(h + table));
    if (h & 32768 || rec === 0) {
      vm.sg8(1136, 0);
      return null;
    }
    remove_object_nodes(vm, rec);
    const [seg, off] = class_far(vm, rec);
    const below = u163(r16(vm, seg, off + 18) + r16(vm, seg, off + 22) + 52);
    const start = u163(rec - below);
    const size = u163(below + r16(vm, seg, off + 20));
    const src = u163(start + size);
    const end = vm.g16(1103);
    const words2 = u163(end - src) >> 1;
    const es = vm.es * 16;
    if (start + 2 * words2 <= 65536 && src + 2 * words2 <= 65536) {
      copy_bytes2(vm, es + start, es + src, 2 * words2);
    } else {
      for (let k = 0; k < words2; k++) vm.mem.w16(es + u163(start + 2 * k), vm.mem.r16(es + u163(src + 2 * k)));
    }
    vm.sg16(1103, u163(end - size));
    let pred = 0, bx = 0;
    for (; ; ) {
      const nxt = vm.g16(u163(bx + table + 4));
      if (vm.g16(901) === nxt) pred = bx;
      bx = nxt;
      if (bx === 0) break;
      const r = vm.g16(u163(bx + table));
      if (rec <= r) vm.sg16(u163(bx + table), u163(r - size));
    }
    h = vm.g16(901);
    vm.sg16(u163(pred + table + 4), vm.g16(u163(h + table + 4)));
    vm.sg16(u163(h + table), 0);
    vm.sg16(u163(h + table + 4), vm.g16(1109));
    vm.sg16(1109, h);
    vm.sg16(1107, vm.g16(1107) - 1);
    if (vm.g16(897) === h) {
      vm.sg16(897, pred);
      return TURN_OVER;
    }
    const bp = vm.g16(u163(vm.g16(897) + table));
    vm.sg16(913, bp);
    return bp;
  }
  function _end_turn(vm) {
    vm.object_gone = true;
    return SKIP;
  }
  function _destroy_statement(vm) {
    if (vm.eval_next() === SKIP) return null;
    const h = vm.dx;
    if (h & 32768 || h === 0) return null;
    vm.sg16(901, h);
    const r = destroy_object(vm, h);
    if (r === TURN_OVER) return _end_turn(vm);
    if (r !== null) vm.bp = r;
    return null;
  }
  function destroy(vm) {
    vm.bx = 65 * 2;
    return _destroy_statement(vm);
  }
  statement(65)(destroy);
  function destroy_now(vm) {
    vm.sg8(1136, 1);
    vm.bx = 222 * 2;
    return _destroy_statement(vm);
  }
  statement(222)(destroy_now);
  function destroy_self(vm) {
    const cur = vm.g16(897);
    if (cur === 0) throw new ProgramExit("statement 0x44 in object 0");
    vm.sg16(901, cur);
    if (destroy_object(vm, cur) === TURN_OVER) return _end_turn(vm);
    return null;
  }
  statement(68)(destroy_self);
  function move_paragraphs(vm, dst, src, paras) {
    let ax = paras >> 4;
    for (; ; ) {
      ax = u163(ax - 256);
      const cx = !(ax & 32768) ? 0 : (paras & 4095) << 4 & 65535;
      const n = (cx - 1 & 65535) + 1;
      copy_bytes2(vm, dst * 16, src * 16, n);
      if (s16(ax) <= 0) return;
      dst = u163(dst + 4096);
      src = u163(src + 4096);
    }
  }
  function unload_class(vm) {
    const cid = vm.g16(899);
    if (cid === 65535 || cid === vm.o16(-16)) return null;
    const found = find_class(vm, cid);
    if (found === null) return null;
    const [seg, , after] = found;
    vm.sg16(915, u163(after - 4));
    vm.sg16(919, seg);
    let nxt = 65535;
    let bx = u163(vm.g16(1081) - 4);
    for (; ; ) {
      bx = u163(bx + 4);
      if (bx === vm.g16(1095)) break;
      const s = vm.g16(u163(bx + 2));
      if (s <= seg || s >= nxt) continue;
      nxt = s;
    }
    vm.sg16(921, nxt);
    if (nxt === 65535) {
      vm.sg16(921, vm.g16(1089));
    } else {
      move_paragraphs(vm, seg, nxt, u163(vm.g16(1089) - nxt));
    }
    let dist = u163(vm.g16(921) - vm.g16(919));
    vm.sg16(1089, u163(vm.g16(1089) - dist));
    vm.sg16(917, dist);
    let di = vm.g16(915);
    let si = u163(di + 4);
    const n = u163(vm.g16(1095) - si);
    if (n) copy_bytes2(vm, CS + di, CS + si, 2 * (n >> 1));
    vm.sg16(1095, u163(vm.g16(1095) - 4));
    vm.sg16(1093, u163(vm.g16(1093) - 1));
    const low = vm.g16(919);
    dist = vm.g16(917);
    di = vm.g16(1081);
    for (; ; ) {
      di = u163(di + 4);
      const s = vm.g16(u163(di - 2));
      if (s >= low) vm.sg16(u163(di - 2), u163(s - dist));
      if (!(di < vm.g16(1095))) break;
    }
    const saved_es = vm.es;
    const es = vm.es = vm.g16(1101);
    let bp = cid;
    const table = vm.g16(1097);
    bx = 0;
    for (; ; ) {
      bx = vm.g16(u163(bx + table + 4));
      if (bx === 0) break;
      si = vm.g16(u163(bx + table));
      if (r16(vm, es, si - 16) === bp) {
        vm.sg16(901, bx);
        const r = destroy_object(vm, bx);
        if (r === TURN_OVER) {
          vm.es = es;
          return _end_turn(vm);
        }
        if (r !== null) bp = r;
        continue;
      }
      if (r16(vm, es, si - 18) < low) continue;
      w16(vm, es, si - 18, r16(vm, es, si - 18) - dist);
      w16(vm, es, si - 6, r16(vm, es, si - 6) - dist);
    }
    let view = vm.g16(1171);
    if (view) {
      const main = vm.g16(1139);
      const ds = vm.g16(1121);
      for (; ; ) {
        let node = r16(vm, es, view + main + 2);
        for (; ; ) {
          node = r16(vm, ds, node + 6);
          if (node === 0) break;
          if (r8(vm, ds, node + 33) === 255) continue;
          for (const k of [10, 20]) {
            const v = r16(vm, ds, node + k);
            if (v >= low) w16(vm, ds, node + k, v - dist);
          }
        }
        view = r16(vm, es, view + main + 4);
        if (view === 0) break;
      }
    }
    vm.es = saved_es;
    if (vm.ds >= vm.g16(919)) vm.ds = u163(vm.ds - vm.g16(917));
    return null;
  }
  function unload(vm) {
    vm.sg16(899, vm.fetch16());
    return unload_class(vm);
  }
  statement(61)(unload);
  function read_file(vm, f, seg, off, n) {
    return f.read(vm, seg, off, n);
  }
  function _bits_reader(vm, f, bseg, boff) {
    const st = { cur: 0, left: 0, di: u163(boff + 8) };
    const bend = vm.g16(953);
    function take(k) {
      const v = st.cur >> 16 - k;
      st.cur = st.cur << k & 65535;
      return v;
    }
    function read(cl) {
      if (!(1 <= cl && cl <= 16)) throw new NotImplementedError(`bit count ${cl}`);
      let ax = 0;
      if (st.left) {
        if (st.left >= cl) {
          st.left -= cl;
          return take(cl);
        }
        const n = st.left;
        cl -= n;
        ax = take(n);
        st.left = 0;
      }
      if (s16(st.di) >= s16(bend)) {
        read_file(vm, f, bseg, boff, 8e3);
        st.di = boff;
      }
      const w = r16(vm, bseg, st.di);
      st.cur = (w >> 8 | w << 8) & 65535;
      st.di = u163(st.di + 2);
      st.left = 16 - cl;
      return (ax << cl | take(cl)) & 65535;
    }
    return read;
  }
  function decompress(vm, f, seg, off, high, low) {
    let di = low + off;
    let ax = high;
    if (di > 65535) ax = u163(ax + 1);
    di &= 65535;
    vm.sg16(957, off);
    vm.sg16(959, seg);
    ax = ((ax & 255) << 8 | ax >> 8) << 4 & 65535;
    const end_seg = u163(seg + ax + (di >> 4));
    di &= 15;
    vm.sg16(26447, end_seg);
    if ((vm.g8(982) & 240) !== 160) {
      throw new NotImplementedError(`compression type 0x${hex(vm.g8(982), 2)} (0x6846/0x686e)`);
    }
    vm.sg16(921, di);
    const bseg = vm.g16(987), boff = vm.g16(985);
    vm.sg16(953, u163(boff + 8e3));
    read_file(vm, f, bseg, boff, 8e3);
    for (let k = 0; k < 8; k++) vm.sg8(27167 + k, r8(vm, bseg, boff + k));
    const bits = _bits_reader(vm, f, bseg, boff);
    let ds = seg, si = off;
    const done = () => {
      const p = u163(ds + (si >> 4));
      if (p !== end_seg) return p > end_seg;
      return (si & 15) >= vm.g16(921);
    };
    while (!done()) {
      if (bits(1)) {
        let n2 = 0;
        for (; ; ) {
          const g = bits(2);
          n2 += g;
          if (g !== 3) break;
        }
        n2 = u163(n2 + 1);
        if (n2 + si > 65535) {
          ds = u163(ds + (si >> 4));
          si &= 15;
        }
        for (let i = 0; i < n2; i++) {
          w8(vm, ds, si, bits(8));
          si = u163(si + 1);
        }
        if (done()) break;
      }
      const idx = bits(3);
      const cl = vm.g8(27167 + idx);
      let n, dist;
      if ((idx & 3) === 0) {
        dist = bits(cl);
        n = 0;
        for (; ; ) {
          const g = bits(3);
          n += g;
          if (g !== 7) break;
        }
        n += 4;
      } else {
        n = idx & 3;
        dist = bits(cl);
      }
      n = u163(n + 1);
      const bp = u163(-dist);
      if (!(si > dist)) {
        const a = u163((u163(dist + 1) | 15) + 1);
        si = u163(si + a);
        ds = u163(ds - (a >> 4));
      }
      if (n + si > 65535) {
        const a = u163((u163(n + si) | 15) + 1);
        si = u163(si - a);
        ds = u163(ds + (a >> 4));
      }
      for (let i = 0; i < n; i++) {
        w8(vm, ds, si, r8(vm, ds, bp + si - 1));
        si = u163(si + 1);
      }
    }
    vm.sg16(915, end_seg);
    vm.sg16(917, vm.g16(921));
    return vm.g16(917);
  }
  function read_plain(vm, f, seg, off, high, low, borrow) {
    let ax = borrow ? u163(high - 1) : high;
    let cx = low, dx = off;
    if (s16(ax) > 0) {
      vm.sg16(913, cx);
      ax &= 15;
      for (; ; ) {
        read_file(vm, f, seg, dx, 65535);
        seg = u163(seg + 4095);
        dx = u163(dx + 15);
        vm.sg16(913, vm.g16(913) + 1);
        if (vm.g16(913) !== 0) ax = u163(ax - 1);
        if (!(s16(ax) > 0)) break;
      }
      cx = vm.g16(913);
    }
    if (cx) read_file(vm, f, seg, dx, cx);
    return [u163(cx + dx), seg];
  }
  function load_body(vm, f, header_size) {
    const seg = vm.g16(1089), off = vm.g16(1087);
    const ax = vm.g16(3950), cx = vm.g16(3948);
    const ah = ax >> 8 & 254;
    vm.sg8(982, ah);
    const low = u163(cx - header_size);
    let end;
    if (ah & 128) {
      end = decompress(vm, f, seg, off, ax & 255, low);
    } else {
      let ds;
      [end, ds] = read_plain(vm, f, seg, off, ah << 8 | ax & 255, low, cx < header_size);
      vm.sg16(915, ds);
    }
    return [seg, off, end];
  }
  function register_class(vm, seg, off, cx) {
    vm.sg16(1089, u163((cx >> 4) + 1 + vm.g16(915)));
    if (vm.g16(1089) > vm.g16(1035)) throw new FatalError(11);
    const cid = r16(vm, seg, off);
    let di = vm.g16(1081);
    for (; ; ) {
      const o = vm.g16(di), s = vm.g16(u163(di + 2));
      di = u163(di + 4);
      if (di > vm.g16(1095)) break;
      if (cid > r16(vm, s, o)) continue;
      let si = vm.g16(1095);
      for (; ; ) {
        vm.sg16(si, vm.g16(u163(si - 4)));
        vm.sg16(u163(si + 2), vm.g16(u163(si - 2)));
        si = u163(si - 4);
        if (si < di) break;
      }
      break;
    }
    di = u163(di - 4);
    vm.sg16(di, off);
    vm.sg16(u163(di + 2), seg);
    vm.sg16(1095, u163(vm.g16(1095) + 4));
    vm.sg16(1093, u163(vm.g16(1093) + 1));
    if (s16(vm.g16(1093)) > s16(vm.g16(1091))) throw new FatalError(4);
    convert_graphics(vm, seg, off);
    convert_sounds(vm, seg, off);
  }
  var CGA_TYPES = [1, 2, 128, 129, 130];
  function convert_graphics(vm, seg, off) {
    let [es, di] = far_add(seg, off, r16(vm, seg, off + 14), r16(vm, seg, off + 16));
    const count = u163(r16(vm, es, di + 4) - 1);
    vm.sg16(917, count);
    if (count & 32768) return;
    let [ds, si] = far_add(es, di, r16(vm, es, di), r16(vm, es, di + 2));
    const lo = r16(vm, es, di + 18);
    let hi = r16(vm, es, di + 20);
    let o = di + lo;
    if (o > 65535) hi += 1;
    o = u163(u163(o) + 32);
    hi &= 65535;
    es = u163(es + (((hi & 255) << 8 | hi >> 8) << 4 & 65535) + (o >> 4));
    di = o & 15;
    const cga = CGA_TYPES.includes(vm.g16(36));
    for (let k = 0; k < 16; k++) {
      const w = r16(vm, es, di + 2 * k);
      if (!cga) vm.sg8(32580, 1);
      w16(vm, es, di + 2 * k, cga ? w & 3855 : w >> 4 & 3855);
    }
    if (cga) vm.sg8(32580, 0);
    vm.sg16(937, r16(vm, es, di));
    for (; ; ) {
      const [gseg, gsi] = far_add(ds, si, r16(vm, ds, si), r16(vm, ds, si + 2));
      const kind = r8(vm, gseg, gsi);
      if (!cga) {
        _convert_planar(vm, es, di, gseg, gsi);
      } else if (kind === 1) {
        w16(vm, es, di, vm.g16(937));
        w8(vm, gseg, gsi + 1, r8(vm, es, di + 2 * r8(vm, gseg, gsi + 1)));
      } else if (kind === 0 || kind === 2) {
        w16(vm, es, di, kind ? vm.g16(937) : 0);
        vm.sg8(32579, kind ? 1 : 0);
        _convert_sprite(vm, es, di, gseg, gsi);
      }
      si = u163(si + 4);
      vm.sg16(917, vm.g16(917) - 1);
      if (vm.g16(917) & 32768) return;
    }
  }
  function _convert_sprite(vm, es, di, ds, si) {
    const words2 = u163((u163(r16(vm, ds, si + 2) + 1) >> 2) - 1);
    vm.sg16(927, r16(vm, ds, si + 4));
    vm.sg16(925, words2);
    si = u163(si + 6);
    let bp = si;
    vm.sg16(961, words2);
    const masked = vm.g8(32579) === 0;
    for (; ; ) {
      vm.sg16(925, vm.g16(961));
      for (; ; ) {
        const w = r16(vm, ds, si);
        si = u163(si + 2);
        let ax = (w >> 8 | w << 8) & 65535;
        let dx = 0;
        const odd_row = vm.g16(927) & 1;
        for (const cx of [4, 3, 2, 1]) {
          let bl = ax >> 8 >> 3 & 30;
          if (cx & 1) bl |= 1;
          if (odd_row) bl ^= 1;
          dx = dx << 2 & 65535;
          dx |= r8(vm, es, di + bl) << 8;
          if ((bl & 30) === 0) dx |= 3;
          ax = ax << 4 & 65535;
        }
        if (masked) {
          w16(vm, ds, bp, dx);
          bp = u163(bp + 2);
        } else {
          w8(vm, ds, bp, dx >> 8);
          bp = u163(bp + 1);
        }
        vm.sg16(925, vm.g16(925) - 1);
        if (vm.g16(925) & 32768) break;
      }
      vm.sg16(927, vm.g16(927) - 1);
      if (vm.g16(927) & 32768) return;
    }
  }
  function _convert_planar(vm, es, di, ds, si) {
    vm.sg16(32581, vm.g16(1185));
    vm.sg16(32583, vm.g16(1187));
    const kind = r8(vm, ds, si);
    if (kind === 1) {
      if (vm.g8(1059) !== 1) {
        w16(vm, es, di, vm.g16(937));
        w8(vm, ds, si + 1, r8(vm, es, di + 2 * r8(vm, ds, si + 1)));
      }
      return;
    }
    if (!(kind === 0 || kind === 2)) return;
    vm.sg8(32579, kind ? 1 : 0);
    w16(vm, es, di, kind ? vm.g16(937) : 0);
    const words2 = u163((u163(r16(vm, ds, si + 2) + 1) >> 2) - 1);
    vm.sg16(927, r16(vm, ds, si + 4));
    vm.sg16(925, words2);
    si = u163(si + 6);
    const bp = si;
    vm.sg16(961, words2);
    const planes = [0, 0, 0, 0];
    for (; ; ) {
      const row = si;
      if (vm.g8(1059) !== 1) {
        vm.sg16(925, vm.g16(961));
        for (; ; ) {
          const w = r16(vm, ds, si);
          let ax = (w >> 8 | w << 8) & 65535;
          let dx = 0;
          const odd_row = vm.g16(927) & 1;
          for (const cx of [4, 3, 2, 1]) {
            let bl = ax >> 8 >> 3 & 30;
            if (cx & 1) bl |= 1;
            if (odd_row) bl ^= 1;
            dx = dx << 4 & 65535;
            dx |= r8(vm, es, di + bl);
            ax = ax << 4 & 65535;
          }
          w16(vm, ds, si, (dx >> 8 | dx << 8) & 65535);
          si = u163(si + 2);
          vm.sg16(925, vm.g16(925) - 1);
          if (vm.g16(925) & 32768) break;
        }
      }
      si = row;
      vm.sg16(925, vm.g16(961));
      for (; ; ) {
        planes[0] = planes[1] = planes[2] = planes[3] = 0;
        for (let k = 0; k < 4; k++) {
          const b = r8(vm, ds, si + k);
          for (let bit = 7; bit >= 0; bit--) {
            const p = 3 - bit & 3;
            planes[p] = (planes[p] << 1 | b >> bit & 1) & 255;
          }
        }
        if (vm.g8(32579) === 1) {
          const pseg = vm.g16(32583), poff = vm.g16(32581);
          for (let k = 0; k < 4; k++) w8(vm, pseg, poff + 8e3 * k, planes[k]);
          vm.sg16(32581, poff + 1);
        } else {
          w16(vm, ds, si, planes[0] | planes[1] << 8);
          w16(vm, ds, si + 2, planes[2] | planes[3] << 8);
        }
        si = u163(si + 4);
        vm.sg16(925, vm.g16(925) - 2);
        if (vm.g16(925) & 32768) break;
      }
      vm.sg16(927, vm.g16(927) - 1);
      if (vm.g16(927) & 32768) break;
    }
    if (vm.g8(32579) === 1) {
      const pseg = vm.g16(32583), n = vm.g16(32581) >> 1;
      let dst = bp;
      for (let k = 0; k < 4; k++) {
        for (let j = 0; j < n; j++) {
          w16(vm, ds, dst, r16(vm, pseg, 8e3 * k + 2 * j));
          dst = u163(dst + 2);
        }
      }
    }
  }
  function convert_sounds(vm, seg, off) {
    if (vm.g8(982) === 0) return;
    const [es, di] = far_add(seg, off, r16(vm, seg, off + 14), r16(vm, seg, off + 16));
    const count = u163(r16(vm, es, di + 16) - 1);
    vm.sg16(917, count);
    if (count & 32768) return;
    let [ds, si] = far_add(es, di, r16(vm, es, di + 12), r16(vm, es, di + 14));
    const bseg = vm.g16(987), boff = vm.g16(985);
    for (; ; ) {
      const [sseg, ssi] = far_add(ds, si, r16(vm, ds, si), r16(vm, ds, si + 2));
      const type = r8(vm, sseg, ssi);
      if ((type === 1 || type === 2) && r8(vm, sseg, ssi + 6) === 1) {
        const data = u163(ssi + 116);
        const cx = u163(r16(vm, sseg, ssi + 2) - 116) >> 1;
        for (let k = 0; k < 2 * (cx >> 1); k++) w8(vm, bseg, boff + k, r8(vm, sseg, data + k));
        let src = boff, dst = data;
        let dl = r8(vm, bseg, src);
        src = u163(src + 1);
        w8(vm, sseg, dst, dl);
        dst = u163(dst + 1);
        const n = u163(cx - 1) || 65536;
        for (let i = 0; i < n; i++) {
          const b = r8(vm, bseg, src);
          src = u163(src + 1);
          for (const nib of [b >> 4, b & 15]) {
            dl = dl + vm.g8(32224 + nib) & 255;
            w8(vm, sseg, dst, dl);
            dst = u163(dst + 1);
          }
        }
        w8(vm, sseg, dst - 1, 0);
        w8(vm, sseg, dst - 2, 0);
        w16(vm, sseg, ssi + 2, r16(vm, sseg, ssi + 2) - 2);
      }
      si = u163(si + 4);
      vm.sg16(917, vm.g16(917) - 1);
      if (vm.g16(917) & 32768) return;
    }
  }
  function load_class(vm, name) {
    if (vm.g16(899) === 0) return load_level(vm, name);
    if (find_class(vm, vm.g16(899)) !== null) {
      vm.cx = u163(vm.g16(1093) * 4 + vm.g16(1081));
      return null;
    }
    const f = open_file(vm, name);
    read_file(vm, f, CS >> 4, 3948, 6);
    if (vm.g16(3952) === 0) return _load_level_body(vm, f);
    const [seg, off, cx] = load_body(vm, f, 6);
    register_class(vm, seg, off, cx);
    vm.cx = cx;
    vm.dx = off;
    return null;
  }
  function init_object_table(vm) {
    const di = vm.g16(1097);
    let bx = 0, cx = 1;
    for (; ; ) {
      bx = u163(bx + 6);
      cx += 1;
      const si = u163(bx + di);
      vm.sg16(u163(si - 2), bx);
      vm.sg16(u163(si - 6), 0);
      vm.sg16(u163(si - 4), 0);
      if (!(s16(cx) < s16(vm.g16(1105)))) break;
    }
    vm.sg16(u163(di + 4), 0);
    vm.sg16(1107, 1);
    vm.sg16(1109, 6);
  }
  function init_display_pool(vm) {
    let si = vm.g16(1111);
    const ds = vm.g16(1113);
    vm.sg16(1119, si);
    vm.sg16(1121, ds);
    si = u163(si + 2);
    vm.sg16(1125, si);
    w16(vm, ds, si + 12, 0);
    w16(vm, ds, si + 14, 0);
    w16(vm, ds, si + 22, 319);
    w16(vm, ds, si + 24, 199);
    si = u163(si + 38);
    w8(vm, ds, si + 1, 0);
    vm.sg16(1615, si);
    si = u163(si + 38);
    vm.sg16(1129, si);
    w16(vm, ds, si + 12, 0);
    w16(vm, ds, si + 14, 0);
    w8(vm, ds, si, 254);
    vm.sg8(1131, 0);
    si = u163(si + 38);
    vm.sg16(1123, si);
    let di = si;
    for (; ; ) {
      si = u163(si + 38);
      if (si > 65497) break;
      w16(vm, ds, di + 4, si);
      di = si;
      if (!(u163((di >> 4) + ds) < vm.g16(1117))) break;
    }
    w16(vm, ds, di - 38 + 4, 0);
  }
  function _load_level_body(vm, f) {
    read_file(vm, f, CS >> 4, 3954, 16);
    let ax = vm.g16(3954);
    vm.sg16(1091, ax);
    const dx = vm.g16(1029);
    vm.sg16(1081, dx);
    vm.sg16(1095, dx);
    const table = u163(((ax >> 2) + 1 << 4) + dx);
    vm.sg16(1097, table);
    ax = vm.g16(3956);
    vm.sg16(1105, ax);
    ax = u163((ax * 6 & 65535) + table);
    const heap = u163((ax >> 4) + 1 + (CS >> 4));
    vm.sg16(1099, 0);
    vm.sg16(1101, heap);
    vm.es = heap;
    vm.sg16(1103, 0);
    const limit2 = u163(heap + (vm.g16(3962) >> 4) + 1);
    vm.sg16(1111, 0);
    vm.sg16(1113, limit2);
    const nodes = u163(vm.g16(3966) + 3);
    const classes = u163(limit2 + ((nodes * 38 & 65535) >> 4) + 1);
    vm.sg16(1115, 0);
    vm.sg16(1117, classes);
    vm.sg16(1083, 0);
    vm.sg16(1085, classes);
    vm.sg16(1087, 0);
    vm.sg16(1089, classes);
    const size = u163(((vm.g16(3960) & 15) << 12) + (vm.g16(3958) >> 4));
    const top = classes + size;
    if (top <= 65535 && top <= vm.g16(1035)) {
      vm.sg16(1035, top);
      vm.sg16(1033, 0);
    }
    vm.sg16(1093, 0);
    vm.sg8(1204, 0);
    vm.sg8(1298, 0);
    vm.sg16(1171, 0);
    vm.sg16(1165, 0);
    vm.sg8(1131, 0);
    vm.sg8(1132, 255);
    vm.sg16(1045, 65535);
    init_object_table(vm);
    init_display_pool(vm);
    const [seg, off, cx] = load_body(vm, f, 22);
    register_class(vm, seg, off, cx);
    vm.sg16(901, 0);
    const rec = init_record(vm, seg, off);
    w16(vm, vm.es, rec - 22, 0);
    vm.sg16(1139, rec);
    vm.sg16(1141, vm.es);
    vm.cx = cx;
    vm.dx = u163(off + 2 + r16(vm, seg, off + 2));
  }
  function load_level(vm, name) {
    const f = open_file(vm, name);
    read_file(vm, f, CS >> 4, 3948, 6);
    _load_level_body(vm, f);
  }
  var LEVEL_FILE = 25666;
  function change_level(vm) {
    let di = vm.g16(1237);
    let k = 0;
    for (; ; ) {
      const c = vm.g8(1547 + k);
      vm.sg8(u163(di), c);
      di = u163(di + 1);
      k += 1;
      if (c === 0) break;
    }
    const sep = vm.g8(1545);
    if (vm.g8(u163(di - 2)) === sep) di = u163(di - 1);
    vm.sg8(u163(di - 1), sep);
    let si = vm.g16(1235);
    if (vm.g8(si) !== 0) {
      for (; ; ) {
        const c = vm.g8(si);
        si = u163(si + 1);
        vm.sg8(di, c);
        di = u163(di + 1);
        if (c === 0) break;
      }
      vm.sg8(u163(di - 1), 0);
    }
    vm.sg8(di, 0);
    const path = latin1(cstring(vm, CS + vm.g16(1237)));
    DOS.chdir(path);
    vm.sg16(899, 0);
    load_class(vm, latin1(cstring(vm, CS + LEVEL_FILE)));
  }
  function load(vm) {
    const cid = vm.fetch16();
    if (cid) {
      vm.sg16(899, cid);
      vm.dx = vm.si;
      const name = latin1(cstring(vm, vm.lin()));
      load_class(vm, name);
      while (vm.fetch8()) {
      }
      return null;
    }
    vm.bx = 69 * 2;
    swap_buffers(vm, 1235, 1237);
    if (vm.eval_item() === SKIP) return null;
    change_level(vm);
    [1235, 1237, 1239].forEach((g, k) => vm.sg16(g, STRING_BUFFERS[k]));
    vm.sg16(897, 0);
    vm.restart_pass = true;
    return SKIP;
  }
  statement(69)(load);
  register_module("ops_life", ops_life_exports);

  // ../../work/legacy/engine/ops_view.js
  var ops_view_exports = {};
  __export(ops_view_exports, {
    ADD_GLYPH: () => ADD_GLYPH,
    BASE_PALETTE: () => BASE_PALETTE,
    CGA_BANK: () => CGA_BANK,
    CGA_PATTERN: () => CGA_PATTERN,
    CGA_STRIDE: () => CGA_STRIDE,
    FREE: () => FREE,
    IMMEDIATE: () => IMMEDIATE,
    IN_GROUP: () => IN_GROUP,
    LAYER_DEPTH: () => LAYER_DEPTH,
    LAYER_MARKER: () => LAYER_MARKER,
    LAYER_ON: () => LAYER_ON,
    MAIN_RECORD: () => MAIN_RECORD,
    MIRROR: () => MIRROR,
    OFFSET: () => OFFSET,
    PALETTE: () => PALETTE,
    POOL: () => POOL,
    SLOT: () => SLOT,
    SNAPSHOT: () => SNAPSHOT,
    SOURCE: () => SOURCE,
    VIEW_LIST: () => VIEW_LIST,
    _axis: () => _axis,
    _cga_fill_rows: () => _cga_fill_rows,
    _cga_next_line: () => _cga_next_line,
    _directory: () => _directory,
    _draw: () => _draw,
    _dseg: () => _dseg,
    _glyph: () => _glyph,
    _graphics_owner: () => _graphics_owner,
    _immediately: () => _immediately,
    _key_match: () => _key_match,
    _output_string: () => _output_string,
    _palette_from_record: () => _palette_from_record,
    _place: () => _place,
    _print_number: () => _print_number,
    _print_string: () => _print_string,
    _remove_slot_nodes: () => _remove_slot_nodes,
    _remove_unused: () => _remove_unused,
    _remove_view_nodes: () => _remove_view_nodes,
    _show: () => _show,
    _unlink_object: () => _unlink_object,
    _view_pair: () => _view_pair,
    allocate_node: () => allocate_node,
    allocate_top: () => allocate_top,
    append_view: () => append_view,
    background_layer: () => background_layer,
    base_palette: () => base_palette,
    box: () => box,
    camera_move: () => camera_move,
    camera_to: () => camera_to,
    cga_copy_to_screen: () => cga_copy_to_screen,
    cga_draw_fill: () => cga_draw_fill,
    cross_product: () => cross_product,
    define_view: () => define_view,
    depth_shift: () => depth_shift,
    es_addr: () => es_addr,
    evaluate_all: () => evaluate_all,
    find_slot: () => find_slot,
    find_view: () => find_view,
    font: () => font,
    free_top: () => free_top,
    graphic_entry: () => graphic_entry,
    graphic_record: () => graphic_record,
    hide_view: () => hide_view,
    insert_by_depth: () => insert_by_depth,
    load_palette_record: () => load_palette_record,
    n16: () => n16,
    n8: () => n8,
    next_same: () => next_same,
    output_char: () => output_char,
    palette: () => palette,
    palette_entry: () => palette_entry,
    palette_lock: () => palette_lock,
    palette_record: () => palette_record,
    pen_by: () => pen_by,
    pen_to: () => pen_to,
    perspective: () => perspective,
    plot: () => plot,
    pointer_image: () => pointer_image,
    priority: () => priority,
    program_palette: () => program_palette,
    remove_all_nodes: () => remove_all_nodes,
    remove_node: () => remove_node,
    s16: () => s162,
    scale_shift: () => scale_shift,
    set_n16: () => set_n16,
    set_n8: () => set_n8,
    show_graphic: () => show_graphic,
    show_palette_record: () => show_palette_record,
    show_view: () => show_view,
    snapping: () => snapping,
    sx8: () => sx84,
    text_position: () => text_position,
    u16: () => u164,
    unlink_from_view: () => unlink_from_view,
    unlink_view: () => unlink_view,
    unused_words: () => unused_words,
    view_flag_5: () => view_flag_5,
    view_offset: () => view_offset,
    window_mode: () => window_mode
  });
  var MAIN_RECORD = 1139;
  var VIEW_LIST = 1171;
  var POOL = 1119;
  var FREE = 1123;
  var IMMEDIATE = 1136;
  var SNAPSHOT = 1143;
  var OFFSET = 1151;
  var SLOT = 1163;
  var MIRROR = 1167;
  var IN_GROUP = 1168;
  var ADD_GLYPH = 1169;
  var SOURCE = 1170;
  var PALETTE = 1449;
  var BASE_PALETTE = 1513;
  function u164(v) {
    return v & 65535;
  }
  function sx84(v) {
    v &= 255;
    return v >= 128 ? v - 256 : v;
  }
  function s162(v) {
    v &= 65535;
    return v >= 32768 ? v - 65536 : v;
  }
  function es_addr(vm, off) {
    return vm.es * 16 + u164(off);
  }
  function view_offset(vm, v = null) {
    return u164(vm.g16(MAIN_RECORD) + (v == null ? vm.o16(-22) : v));
  }
  function _dseg(vm) {
    return vm.g16(POOL + 2) * 16;
  }
  function n8(vm, n, off) {
    return vm.mem.r8(_dseg(vm) + u164(n + off));
  }
  function n16(vm, n, off) {
    return vm.mem.r16(_dseg(vm) + u164(n + off));
  }
  function set_n8(vm, n, off, v) {
    vm.mem.w8(_dseg(vm) + u164(n + off), v);
  }
  function set_n16(vm, n, off, v) {
    vm.mem.w16(_dseg(vm) + u164(n + off), v);
  }
  function evaluate_all(vm, n) {
    const out = [];
    for (let i = 0; i < n; i++) {
      if (vm.evaluate() === SKIP) return null;
      out.push(vm.dx);
    }
    return out;
  }
  function append_view(vm, v) {
    const main = vm.g16(MAIN_RECORD);
    vm.mem.w16(es_addr(vm, v + main + 4), 0);
    let p = vm.g16(VIEW_LIST);
    if (p === 0) {
      vm.sg16(VIEW_LIST, v);
      return;
    }
    for (; ; ) {
      const nxt = vm.mem.r16(es_addr(vm, p + main + 4));
      if (nxt === 0) break;
      p = nxt;
    }
    vm.mem.w16(es_addr(vm, p + main + 4), v);
  }
  function unlink_view(vm, v) {
    const main = vm.g16(MAIN_RECORD);
    let p = vm.g16(VIEW_LIST);
    if (p === 0) return;
    if (p === v) {
      vm.sg16(VIEW_LIST, vm.mem.r16(es_addr(vm, v + main + 4)));
      return;
    }
    for (; ; ) {
      const nxt = vm.mem.r16(es_addr(vm, p + main + 4));
      if (nxt === v) {
        vm.mem.w16(es_addr(vm, p + main + 4), vm.mem.r16(es_addr(vm, v + main + 4)));
        return;
      }
      p = nxt;
      if (nxt === 0) return;
    }
  }
  function cross_product(vm, vb) {
    const b = (k) => sx84(vm.mem.r8(es_addr(vm, vb + k)));
    let dx = 0;
    for (const [dest, [a1, b1, a2, b2]] of [
      [38, [33, 37, 36, 34]],
      [39, [34, 35, 37, 32]],
      [40, [32, 36, 35, 33]]
    ]) {
      dx = u164(b(a1) * b(b1) - b(a2) * b(b2));
      vm.mem.w16(es_addr(vm, vb + dest), dx);
    }
    return dx;
  }
  function _graphics_owner(vm) {
    return vm.g8(SOURCE) ? vm.g16(MAIN_RECORD) : vm.bp;
  }
  function _directory(vm) {
    const a = es_addr(vm, _graphics_owner(vm) - 20);
    const off = vm.mem.r16(a), seg = vm.mem.r16(a + 2);
    const base = seg * 16;
    let bx = u164(off + vm.mem.r16(base + u164(off + 14)));
    bx = u164(bx + vm.mem.r16(base + bx));
    return [seg, bx];
  }
  function graphic_entry(vm, g) {
    const [seg, d] = _directory(vm);
    return [seg, u164(d + 4 * g)];
  }
  function graphic_record(vm, g) {
    let [seg, bx] = graphic_entry(vm, g);
    const base = seg * 16;
    let cx = vm.mem.r16(base + bx);
    let ax = vm.mem.r16(base + u164(bx + 2));
    const total = bx + cx;
    bx = u164(total);
    if (total > 65535) ax = u164(ax + 1);
    ax = u164(((ax & 255) << 8 | ax >> 8) << 4);
    ax = u164(ax + seg);
    cx = bx >> 4;
    ax = u164(ax + cx);
    return [ax, bx & 15, cx];
  }
  function _key_match(vm, n) {
    return n16(vm, n, 2) === vm.o16(-22) && n8(vm, n, 1) === vm.g8(SLOT);
  }
  function find_slot(vm) {
    let prev = 0, n = vm.o16(-24);
    if (n === 0) return [false, 0, 0, null];
    const view = vm.o16(-22), slot = vm.g8(SLOT);
    for (; ; ) {
      const nv = n16(vm, n, 2);
      if (s162(view) < s162(nv)) {
        [prev, n] = [n, n16(vm, n, 4)];
        if (n === 0) return [false, prev, n, view];
        continue;
      }
      if (view !== nv) return [false, prev, n, view];
      const ns = n8(vm, n, 1);
      if (sx84(slot) < sx84(ns)) {
        [prev, n] = [n, n16(vm, n, 4)];
        if (n === 0) return [false, prev, n, view];
        continue;
      }
      return [slot === ns, prev, n, view];
    }
  }
  function next_same(vm, n) {
    const prev = n;
    n = n16(vm, n, 4);
    if (n === 0) return [false, prev, n];
    return [_key_match(vm, n), prev, n];
  }
  function find_view(vm) {
    let prev = 0, n = vm.o16(-24);
    if (n === 0) return [false, 0, 0, null];
    const view = vm.o16(-22);
    for (; ; ) {
      const nv = n16(vm, n, 2);
      if (s162(view) < s162(nv)) {
        [prev, n] = [n, n16(vm, n, 4)];
        if (n === 0) return [false, prev, n, view];
        continue;
      }
      return [view === nv, prev, n, view];
    }
  }
  function allocate_node(vm, prev, before) {
    const n = vm.g16(FREE);
    if (n === 0) throw new FatalError(10);
    vm.sg16(FREE, n16(vm, n, 4));
    if (prev === 0) vm.so16(-24, n);
    else set_n16(vm, prev, 4, n);
    set_n16(vm, n, 4, before);
    set_n16(vm, n, 2, vm.o16(-22));
    set_n8(vm, n, 1, vm.g8(SLOT));
    set_n8(vm, n, 0, 255);
    const window2 = vm.mem.r16(es_addr(vm, view_offset(vm) + 2));
    set_n16(vm, n, 6, n16(vm, window2, 6));
    set_n16(vm, window2, 6, n);
    return n;
  }
  function unlink_from_view(vm, n) {
    const va = es_addr(vm, vm.g16(MAIN_RECORD) + n16(vm, n, 2) + 2);
    if (n === vm.mem.r16(va)) {
      vm.mem.w16(va, n16(vm, n, 6));
      return;
    }
    let p = vm.mem.r16(va);
    while (n16(vm, p, 6) !== n) p = n16(vm, p, 6);
    set_n16(vm, p, 6, n16(vm, n, 6));
  }
  function remove_node(vm, prev, n) {
    if (vm.g8(IMMEDIATE) === 0 && !(n8(vm, n, 0) & 128)) {
      set_n8(vm, n, 0, 1);
      _unlink_object(vm, prev, n);
    } else {
      _unlink_object(vm, prev, n);
      set_n16(vm, n, 4, vm.g16(FREE));
      vm.sg16(FREE, n);
      unlink_from_view(vm, n);
    }
    return prev === 0 ? vm.o16(-24) : n16(vm, prev, 4);
  }
  function _unlink_object(vm, prev, n) {
    if (prev === 0) vm.so16(-24, n16(vm, n, 4));
    else set_n16(vm, prev, 4, n16(vm, n, 4));
  }
  function program_palette(vm) {
    vm.dac = vm.mem.m.slice(CS + PALETTE, CS + PALETTE + 32);
  }
  function load_palette_record(vm, lin) {
    if (vm.g8(1059) && vm.g8(1137) === 0) {
      for (let k = 0; k < 32; k++) vm.sg8(PALETTE + k, vm.mem.r8(lin + 2 + k));
      program_palette(vm);
    }
    vm.sg8(1137, 0);
  }
  function show_graphic(vm) {
    vm.sg8(IN_GROUP, 0);
    _show(vm);
  }
  function _show(vm) {
    const [seg, off] = graphic_record(vm, vm.dx);
    const rec = seg * 16 + off;
    const kind = vm.mem.r8(rec);
    if (kind & 128) {
      if (kind === 254) {
        show_palette_record(vm, off);
        return;
      }
      const count = vm.mem.r8(rec + 1);
      let p = u164(off + 2);
      for (let i = 0; i < count; i++) {
        const saved = [MIRROR, OFFSET, OFFSET + 2, OFFSET + 4].map((a) => vm.g16(a));
        vm.sg8(IN_GROUP, 1);
        let child = vm.mem.r16(seg * 16 + p);
        let [dx, dy, dz] = [2, 4, 6].map((k) => vm.mem.r16(seg * 16 + u164(p + k)));
        p = u164(p + 8);
        if (vm.g8(MIRROR)) dx = u164(-dx);
        vm.sg16(OFFSET, vm.g16(OFFSET) + dx);
        vm.sg16(OFFSET + 2, vm.g16(OFFSET + 2) + dy);
        vm.sg16(OFFSET + 4, vm.g16(OFFSET + 4) + dz);
        if (child & 32768) {
          child &= 32767;
          vm.sg8(MIRROR, vm.g8(MIRROR) ^ 1);
        }
        vm.dx = child;
        _show(vm);
        const back = saved.slice().reverse();
        [OFFSET + 4, OFFSET + 2, OFFSET, MIRROR].forEach((a, k) => vm.sg16(a, back[k]));
      }
    } else {
      _place(vm);
    }
    if (vm.g8(IN_GROUP) === 0) _remove_unused(vm);
    vm.sg8(ADD_GLYPH, 0);
  }
  function show_palette_record(vm, off) {
    load_palette_record(vm, es_addr(vm, off));
    throw new OriginalCrash("palette record shown through 0x2360: the original returns to address SI");
  }
  function _place(vm) {
    let [found, prev, n] = find_slot(vm);
    if (vm.g8(ADD_GLYPH) || vm.g8(IN_GROUP)) {
      for (; ; ) {
        if (!found) {
          n = allocate_node(vm, prev, n);
          break;
        }
        if (n8(vm, n, 0) === 0) {
          set_n8(vm, n, 0, 2);
          break;
        }
        [found, prev, n] = next_same(vm, n);
      }
    } else {
      if (!found) n = allocate_node(vm, prev, n);
      if (!(n8(vm, n, 0) & 128)) set_n8(vm, n, 0, 2);
    }
    const [seg, entry] = graphic_entry(vm, vm.dx);
    set_n16(vm, n, 18, entry);
    set_n16(vm, n, 20, seg);
    set_n8(vm, n, 35, vm.g8(MIRROR));
    set_n16(vm, n, 30, vm.o16(-42));
    set_n8(vm, n, 32, vm.o8(-43));
    set_n8(vm, n, 36, vm.o8(-44));
    set_n8(vm, n, 37, vm.o8(-45));
    set_n8(vm, n, 28, vm.o8(-37));
    if (!(vm.o8(-37) & 128)) {
      set_n8(vm, n, 29, vm.o8(-39));
      set_n8(vm, n, 28, vm.o8(-38));
      if (vm.o8(-38) & 128) {
        set_n8(vm, n, 29, 0);
        set_n8(vm, n, 28, vm.mem.r8(es_addr(vm, view_offset(vm) + 31)));
      }
    }
    for (let k = 0; k < 3; k++) set_n16(vm, n, 22 + 2 * k, vm.g16(SNAPSHOT + 2 * k) + vm.g16(OFFSET + 2 * k));
  }
  function _remove_unused(vm) {
    let [found, prev, n] = find_slot(vm);
    if (!found) return;
    for (; ; ) {
      if (n8(vm, n, 0) !== 0) {
        [found, prev, n] = next_same(vm, n);
        if (!found) return;
        continue;
      }
      n = remove_node(vm, prev, n);
      if (n === 0 || !_key_match(vm, n)) return;
    }
  }
  function camera_move(vm) {
    const v = evaluate_all(vm, 3);
    if (v == null) return void 0;
    const vb = view_offset(vm);
    v.forEach((d, k) => vm.mem.w16(es_addr(vm, vb + 42 + 2 * k), d));
    vm.mem.w8(es_addr(vm, vb), vm.mem.r8(es_addr(vm, vb)) | 128);
  }
  statement(56)(camera_move);
  function camera_to(vm) {
    const v = evaluate_all(vm, 3);
    if (v == null) return void 0;
    const vb = view_offset(vm);
    for (const k of [2, 1, 0]) {
      const cam = vm.mem.r16(es_addr(vm, vb + 22 + 2 * k));
      vm.dx = u164(v[k] - cam);
      vm.mem.w16(es_addr(vm, vb + 42 + 2 * k), vm.dx);
    }
    vm.mem.w8(es_addr(vm, vb), vm.mem.r8(es_addr(vm, vb)) | 128);
  }
  statement(57)(camera_to);
  function define_view(vm) {
    const v = vm.fetch16();
    const vb = u164(v + vm.g16(MAIN_RECORD));
    const at = (k) => es_addr(vm, vb + k);
    vm.mem.w8(at(0), vm.mem.r8(at(0)) | 64);
    vm.mem.w8(at(1), vm.fetch8());
    for (let k = 0; k < 32; k++) vm.mem.w8(at(6 + k), vm.fetch8());
    vm.cx = 0;
    const n = u164(vm.g16(POOL) + vm.g16(FREE));
    if (n === 0) throw new FatalError(10);
    vm.sg16(FREE, n16(vm, n, 4));
    vm.mem.w16(at(2), n);
    set_n16(vm, n, 6, 0);
    vm.mem.w16(at(4), 0);
    set_n8(vm, n, 1, vm.mem.r8(at(1)));
    const x = vm.mem.r16(at(14)), y = vm.mem.r16(at(16));
    set_n16(vm, n, 12, x & 65520);
    set_n16(vm, n, 14, y);
    set_n16(vm, n, 16, 32767);
    set_n16(vm, n, 22, u164(x + vm.mem.r16(at(18))) | 15);
    set_n16(vm, n, 24, u164(y + vm.mem.r16(at(20))));
    for (const k of [42, 44, 46]) vm.mem.w16(at(k), 0);
    append_view(vm, v);
    vm.dx = cross_product(vm, vb);
  }
  statement(70)(define_view);
  function show_view(vm) {
    const v = vm.fetch16();
    const a = es_addr(vm, v + vm.g16(MAIN_RECORD));
    vm.mem.w8(a, vm.mem.r8(a) & 191 | 128);
    unlink_view(vm, v);
    append_view(vm, v);
  }
  statement(78)(show_view);
  function hide_view(vm) {
    const a = es_addr(vm, vm.fetch16() + vm.g16(MAIN_RECORD));
    vm.mem.w8(a, vm.mem.r8(a) | 64);
  }
  statement(79)(hide_view);
  function _view_pair(off, add_view) {
    return function h(vm) {
      if (vm.evaluate() === SKIP || vm.evaluate_keep() === SKIP) return void 0;
      const view = vm.o16(-22);
      if (view === 0) return void 0;
      const b = u164(vm.g16(MAIN_RECORD) + (add_view ? view : 0));
      vm.mem.w16(es_addr(vm, b + off), vm.dx);
      vm.mem.w16(es_addr(vm, b + off + 2), vm.cx);
      vm.mem.w8(es_addr(vm, b), vm.mem.r8(es_addr(vm, b)) | 128);
    };
  }
  statement(192)(_view_pair(10, true));
  statement(193)(_view_pair(14, false));
  statement(194)(_view_pair(18, false));
  function _axis(off, recompute) {
    return function h(vm) {
      if (vm.o8(-22) === 0) return void 0;
      const v = evaluate_all(vm, 3);
      if (v == null) return void 0;
      const vb = view_offset(vm);
      for (const k of [2, 1, 0]) vm.mem.w8(es_addr(vm, vb + off + k), v[k]);
      vm.dx = v[0];
      if (recompute) vm.dx = cross_product(vm, vb);
      vm.mem.w8(es_addr(vm, vb), vm.mem.r8(es_addr(vm, vb)) | 128);
    };
  }
  statement(195)(_axis(32, false));
  statement(196)(_axis(35, true));
  function perspective(vm) {
    if (vm.evaluate() === SKIP || vm.evaluate_keep() === SKIP) return void 0;
    const view = vm.o16(-22);
    if (view === 0) return void 0;
    const vb = u164(vm.g16(MAIN_RECORD) + view);
    vm.mem.w8(es_addr(vm, vb + 29), vm.dx);
    vm.cx = vm.cx & 65280 | vm.cx - 1 & 255;
    vm.mem.w8(es_addr(vm, vb + 30), vm.cx);
    if (vm.evaluate() === SKIP) return void 0;
    vm.mem.w8(es_addr(vm, vb + 31), vm.dx);
    vm.mem.w8(es_addr(vm, vb), vm.mem.r8(es_addr(vm, vb)) | 128);
  }
  statement(197)(perspective);
  function scale_shift(vm) {
    if (vm.evaluate() === SKIP) return void 0;
    if (vm.o16(-22) === 0) return void 0;
    const b = vm.g16(MAIN_RECORD);
    vm.mem.w8(es_addr(vm, b + 28), vm.dx);
    vm.mem.w8(es_addr(vm, b), vm.cx & 255 | 128);
  }
  statement(198)(scale_shift);
  function window_mode(vm) {
    const v = evaluate_all(vm, 6);
    if (v == null) return void 0;
    v.forEach((d, k) => vm.sg16(19231 + 2 * k, d));
    vm.sg16(19243, 0);
    const view = vm.o16(-22);
    if (view & 32768) return void 0;
    const a = es_addr(vm, view + vm.g16(MAIN_RECORD) + 1);
    vm.mem.w8(a, vm.mem.r8(a) & 231);
    if (vm.g16(19231)) vm.mem.w8(a, vm.mem.r8(a) | 24);
  }
  statement(209)(window_mode);
  function unused_words(vm) {
    const v = evaluate_all(vm, 8);
    if (v == null) return void 0;
    v.forEach((d, k) => vm.sg16(19231 + 2 * k, d));
  }
  statement(210)(unused_words);
  function view_flag_5(vm) {
    const v = evaluate_all(vm, 4);
    if (v == null) return void 0;
    vm.sg8(1661, v[0]);
    for (let k = 1; k < 4; k++) vm.sg16(1661 + 2 * k, v[k]);
    if (vm.g8(1661)) {
      const a = es_addr(vm, view_offset(vm));
      vm.mem.w8(a, vm.mem.r8(a) | 32);
    }
  }
  statement(224)(view_flag_5);
  var LAYER_ON = 1611;
  var LAYER_MARKER = 1615;
  var LAYER_DEPTH = 1625;
  function allocate_top(vm, size) {
    const paras = u164((u164(size + 16) >> 4) + 1);
    const seg = u164(vm.g16(1035) - paras);
    if (seg < vm.g16(1089)) return [0, 0];
    vm.sg16(1035, seg);
    vm.mem.w16(seg * 16, paras);
    return [u164(seg + 1), 0];
  }
  function free_top(vm, seg) {
    seg = u164(seg - 1);
    if (seg === vm.g16(1035)) vm.sg16(1035, seg + vm.mem.r16(seg * 16));
  }
  function insert_by_depth(vm, n, first) {
    const depth = s162(n16(vm, n, 16)), prio = sx84(n8(vm, n, 32)), slot = sx84(n8(vm, n, 1));
    const order = (key2) => {
      const own = [depth, prio, slot];
      for (let k = 0; k < 3; k++) {
        if (own[k] !== key2[k]) return own[k] < key2[k] ? -1 : 1;
      }
      return 0;
    };
    let p = first;
    if (vm.g8(1612) && n !== vm.g16(LAYER_MARKER)) {
      if (depth < s162(vm.g16(LAYER_DEPTH))) p = vm.g16(LAYER_MARKER);
      else vm.sg8(1614, 1);
    }
    let prev;
    for (; ; ) {
      [prev, p] = [p, n16(vm, p, 6)];
      if (p === 0) break;
      if (n8(vm, p, 0) & 128) continue;
      const c = order([s162(n16(vm, p, 16)), sx84(n8(vm, p, 32)), sx84(n8(vm, p, 1))]);
      if (c < 0) continue;
      if (c > 0) break;
      if (n8(vm, n, 0) === 255) break;
    }
    set_n16(vm, n, 6, p);
    set_n16(vm, prev, 6, n);
    set_n8(vm, n, 0, 0);
  }
  function background_layer(vm) {
    const old = vm.g8(LAYER_ON);
    for (let k = 0; k < 6; k++) {
      if (vm.evaluate() === SKIP) return void 0;
      if (k === 0) vm.sg8(LAYER_ON, vm.dx);
      else vm.sg16(LAYER_DEPTH + 2 * (k - 1), vm.dx);
    }
    vm.dx = old;
    const marker = vm.g16(LAYER_MARKER);
    const wb = view_offset(vm);
    const mode = es_addr(vm, wb + 1);
    const on = vm.g8(LAYER_ON);
    if (old === on) return void 0;
    if (on === 0) {
      if (vm.g8(1058) === 0) free_top(vm, vm.g16(1623));
      vm.sg8(1614, 0);
      vm.sg8(1613, 0);
      vm.mem.w8(mode, vm.mem.r8(mode) & 251);
      let p2 = vm.mem.r16(es_addr(vm, wb + 2));
      while (p2) {
        if (n16(vm, p2, 6) === marker) {
          set_n16(vm, p2, 6, n16(vm, marker, 6));
          break;
        }
        p2 = n16(vm, p2, 6);
      }
      return void 0;
    }
    const settings = [
      [1635, (u164(vm.mem.r16(es_addr(vm, wb + 18)) + 1) >> 4) * 4],
      [1627, 0],
      [1629, 0],
      [1631, 319],
      [1633, 199],
      [1635, 80]
    ];
    for (const [addr, value] of settings) vm.sg16(addr, value);
    if (vm.g8(1058) === 0) {
      const size = u164(vm.g16(1635) * u164(vm.g16(1633) - vm.g16(1629) + 1) + 16);
      const [seg, off] = allocate_top(vm, size);
      if (seg === 0) {
        vm.sg8(LAYER_ON, 0);
        return void 0;
      }
      vm.sg16(1623, seg);
      vm.sg16(1621, off);
    } else if (vm.g8(1055) === 0) {
      vm.sg8(LAYER_ON, 0);
      return void 0;
    }
    set_n16(vm, marker, 2, vm.o16(-22));
    set_n16(vm, marker, 12, vm.g16(1627));
    set_n16(vm, marker, 14, vm.g16(1629));
    set_n16(vm, marker, 16, vm.g16(LAYER_DEPTH));
    set_n8(vm, marker, 32, 128);
    set_n8(vm, marker, 1, 128);
    set_n16(vm, marker, 30, 65535);
    set_n16(vm, marker, 33, 65535);
    set_n8(vm, marker, 0, 0);
    vm.mem.w8(mode, vm.mem.r8(mode) | 4);
    vm.sg8(1612, 0);
    const window2 = vm.mem.r16(es_addr(vm, wb + 2));
    insert_by_depth(vm, marker, window2);
    let p = n16(vm, window2, 6);
    while (p !== marker) {
      set_n8(vm, p, 0, 2);
      p = n16(vm, p, 6);
      if (p === 0) break;
    }
  }
  statement(223)(background_layer);
  function _draw(source, invert, with_offset) {
    return function h(vm) {
      vm.sg8(SOURCE, source);
      vm.sg8(MIRROR, vm.o8(-3) ^ (invert ? 1 : 0));
      if (with_offset) {
        for (let k = 0; k < 3; k++) {
          if (vm.evaluate() === SKIP) return void 0;
          vm.sg16(OFFSET + 2 * k, vm.dx);
        }
        if (vm.evaluate() === SKIP || vm.evaluate_keep() === SKIP) return void 0;
        vm.sg16(SLOT, vm.cx);
      } else {
        if (vm.evaluate() === SKIP) return void 0;
        for (let k = 0; k < 3; k++) vm.sg16(OFFSET + 2 * k, 0);
        vm.sg16(SLOT, 0);
      }
      show_graphic(vm);
    };
  }
  statement(72)(_draw(0, false, false));
  statement(73)(_draw(0, false, true));
  statement(166)(_draw(0, true, false));
  statement(167)(_draw(0, true, true));
  statement(168)(_draw(1, false, false));
  statement(169)(_draw(1, false, true));
  statement(170)(_draw(1, false, false));
  statement(171)(_draw(1, true, true));
  function _remove_view_nodes(vm) {
    let [found, prev, n, cx] = find_view(vm);
    if (cx != null) vm.cx = cx;
    if (found) {
      for (; ; ) {
        n = remove_node(vm, prev, n);
        if (n === 0 || n16(vm, n, 2) !== vm.o16(-22)) break;
      }
    }
    vm.sg8(IMMEDIATE, 0);
  }
  function _remove_slot_nodes(vm) {
    if (vm.evaluate() === SKIP) return void 0;
    vm.sg8(SLOT, vm.dx);
    for (; ; ) {
      const [found, prev, n, cx] = find_slot(vm);
      if (cx != null) vm.cx = cx;
      if (!found) break;
      remove_node(vm, prev, n);
    }
    vm.sg8(IMMEDIATE, 0);
  }
  function remove_all_nodes(vm) {
    let n = vm.o16(-24);
    while (n) n = remove_node(vm, 0, n);
    vm.sg8(IMMEDIATE, 0);
  }
  function _immediately(body) {
    return function h(vm) {
      vm.sg8(IMMEDIATE, 1);
      return body(vm);
    };
  }
  statement(74)(_remove_view_nodes);
  statement(75)(_remove_slot_nodes);
  statement(80)(remove_all_nodes);
  statement(219)(_immediately(_remove_view_nodes));
  statement(220)(_immediately(remove_all_nodes));
  statement(221)(_immediately(_remove_slot_nodes));
  function depth_shift(vm) {
    const v = evaluate_all(vm, 1);
    if (v == null) return void 0;
    vm.so8(-38, vm.dx);
    if (vm.evaluate() === SKIP) return void 0;
    vm.so8(-39, vm.dx);
  }
  statement(199)(depth_shift);
  function priority(vm) {
    if (vm.evaluate() === SKIP) return void 0;
    vm.so8(-43, vm.dx);
  }
  statement(207)(priority);
  function snapping(vm) {
    if (vm.evaluate() === SKIP) return void 0;
    const g = vm.dx;
    let s = 0;
    for (const [shift, bit] of [[4, 16], [3, 8], [2, 4], [1, 2]]) {
      if (g & bit) {
        s = shift;
        break;
      }
    }
    vm.so8(-44, s);
    if (vm.evaluate() === SKIP) return void 0;
    vm.so8(-45, vm.dx);
  }
  statement(208)(snapping);
  function _glyph(vm, c) {
    const d = u164(c - vm.g16(1053));
    if (d & 32768 || d >= vm.g16(1051)) return null;
    return u164(d + vm.g16(1045));
  }
  function output_char(vm, c) {
    const mode = vm.g8(1057);
    if (mode === 0) {
      vm.stdout = (vm.stdout ?? "") + String.fromCharCode(c);
    } else if (mode === 1) {
      if (c === 10 || c === 13) {
        if (c === 13) vm.sg16(1037, vm.g16(1047) >> 1);
        vm.sg16(1039, vm.g16(1039) + vm.g8(1049));
        return;
      }
      if (c !== 32) {
        if (vm.g16(1045) & 32768) return;
        if (_glyph(vm, c) != null) {
          vm.sg8(SOURCE, 1);
          vm.sg8(MIRROR, 0);
        }
      }
      vm.sg16(1037, vm.g16(1037) + vm.g8(1047));
    } else if (mode === 2) {
      if (c === 10) {
        vm.sg16(OFFSET + 4, vm.g16(OFFSET + 4) - vm.g8(1049));
        return;
      }
      if (c === 13) {
        vm.sg16(OFFSET, 0);
        return;
      }
      if (c !== 32) {
        if (vm.g16(1045) & 32768) return;
        const g = _glyph(vm, c);
        if (g != null) {
          vm.sg8(SOURCE, 1);
          vm.sg8(MIRROR, 0);
          vm.sg8(ADD_GLYPH, 1);
          const saved = vm.dx;
          vm.dx = g;
          show_graphic(vm);
          vm.dx = saved;
        }
      }
      vm.sg16(OFFSET, vm.g16(OFFSET) + vm.g8(1047));
    }
  }
  function _output_string(vm, at) {
    // Forward a read-only snapshot to the optional subtitle layer.
    if (window.onGameLine) {
      let str = "";
      for (let j = 0; j < 144; j++) {
        const ch = vm.g8((at + j) & 65535);
        if (!ch) break;
        str += String.fromCharCode(ch);
      }
      window.onGameLine(str);
    }
    for (; ; ) {
      const c = vm.g8(at);
      at = u164(at + 1);
      if (c === 0) return;
      output_char(vm, c);
    }
  }
  function _print_number(mode) {
    return function h(vm) {
      vm.sg8(1057, mode);
      if (vm.evaluate() === SKIP) return void 0;
      const buf = vm.g16(1235);
      format_number(vm, vm.dx, buf);
      _output_string(vm, buf);
    };
  }
  function _print_string(mode) {
    return function h(vm) {
      vm.sg8(1057, mode);
      vm.bx = VALUE_STACK;
      swap_buffers(vm, 1235, 1237);
      if (vm.eval_item() === SKIP) return void 0;
      _output_string(vm, vm.g16(1235));
    };
  }
  statement(182)(_print_number(1));
  statement(183)(_print_string(1));
  statement(184)(_print_number(2));
  statement(185)(_print_string(2));
  function font(vm) {
    const v = evaluate_all(vm, 5);
    if (v == null) return void 0;
    vm.sg16(1053, v[0]);
    vm.sg16(1045, v[1]);
    vm.sg8(1047, v[2]);
    vm.sg8(1049, v[3]);
    vm.sg16(1051, v[4]);
  }
  statement(186)(font);
  function text_position(vm) {
    const v = evaluate_all(vm, 4);
    if (v == null) return void 0;
    for (let k = 0; k < 3; k++) vm.sg16(OFFSET + 2 * k, v[k]);
    vm.sg8(SLOT, v[3]);
  }
  statement(191)(text_position);
  function plot(vm) {
    if (vm.evaluate() === SKIP) return void 0;
    vm.sg16(1037, vm.dx);
    if (vm.evaluate() === SKIP) return void 0;
    vm.sg16(1039, vm.dx);
    vm.cx = vm.g16(1037);
  }
  statement(121)(plot);
  var CGA_PATTERN = 49504;
  var CGA_STRIDE = 80;
  var CGA_BANK = 8192;
  function _cga_next_line(di, step) {
    di = u164(di + step) ^ CGA_BANK;
    return di & CGA_BANK ? u164(di - CGA_STRIDE) : di;
  }
  function cga_draw_fill(vm, item) {
    const g16 = (o) => vm.g16(o), sg16 = (o, v) => vm.sg16(o, v);
    const g8 = (o) => vm.g8(o), sg8 = (o, v) => vm.sg8(o, v);
    const off = n16(vm, item, 8);
    let seg = n16(vm, item, 10);
    let high = vm.mem.r16(seg * 16 + u164(off + 2));
    const total = off + vm.mem.r16(seg * 16 + off);
    if (total > 65535) high = u164(high + 1);
    high = u164(((high & 255) << 8 | high >> 8) << 4);
    let si = u164(total);
    seg = u164(seg + high + (si >> 4));
    si &= 15;
    const rec162 = (k) => vm.mem.r16(seg * 16 + u164(si + k));
    sg16(2293, si);
    sg8(1203, n8(vm, item, 34));
    const kind = vm.mem.r8(seg * 16 + si);
    sg8(1205, kind);
    sg8(1206, g8(CGA_PATTERN + (vm.mem.r8(seg * 16 + si + 1) & 3)));
    const w = rec162(2), h = rec162(4);
    sg16(2297, s162(u164(w + 1)) >> 1);
    const x0 = n16(vm, item, 12), y0 = n16(vm, item, 14);
    const x1 = u164(x0 + w), y1 = u164(y0 + h);
    if (s162(x0) > s162(g16(1217)) || s162(y0) > s162(g16(1219)) || s162(x1) < s162(g16(1213)) || s162(y1) < s162(g16(1215))) {
      return;
    }
    sg16(1193, s162(x0) >= s162(g16(1213)) ? x0 : g16(1213));
    sg16(1195, s162(y0) >= s162(g16(1215)) ? y0 : g16(1215));
    sg16(1197, s162(x1) <= s162(g16(1217)) ? x1 : g16(1217));
    sg16(1199, s162(y1) <= s162(g16(1219)) ? y1 : g16(1219));
    sg16(2273, g16(1181) - g16(1177) + 1);
    let di = u164(CGA_STRIDE * (g16(1195) >> 1) + (g16(1193) >> 2));
    if (g16(1195) & 1) di ^= CGA_BANK;
    sg16(2289, di);
    const cx = u164((g16(1197) | 3) - (g16(1193) & 65532) + 1) >> 2;
    sg16(2281, cx);
    sg16(2277, CGA_STRIDE - cx);
    if (kind !== 1 || g8(1203) !== 0) {
      throw new NotImplementedError("CGA renderer: only the fill record of statement 0x7c is modelled");
    }
    sg16(2275, u164((u164((u164(w + 1) >> 2) - cx) << 1) - 2));
    sg8(1201, 0);
    sg8(1202, 0);
    sg16(2285, x0 & 3);
    if (x0 & 3) {
      if (s162(x0) > s162(g16(1213))) {
        sg8(1201, 1);
        sg16(2275, g16(2275) + 2);
      }
      if (s162(x1) < s162(g16(1217))) {
        sg8(1202, 1);
        sg16(2281, g16(2281) - 1);
        sg16(2275, g16(2275) + 2);
      }
    }
    sg16(931, g16(1199) - g16(1195) + 1);
    _cga_fill_rows(vm, g16(2289), g16(1639));
  }
  function _cga_fill_rows(vm, di, buffer) {
    const g16 = (o) => vm.g16(o), sg16 = (o, v) => vm.sg16(o, v);
    const g8 = (o) => vm.g8(o), sg8 = (o, v) => vm.sg8(o, v);
    sg8(1201, 0);
    sg8(1202, 0);
    if (s162(g16(1193)) > s162(g16(1175)) && g16(1193) & 3) sg8(1201, 1);
    if (s162(g16(1197)) < s162(g16(1179)) && (g16(1197) & 3) !== 3) sg8(1202, 1);
    const pattern = g8(1206);
    sg8(1207, 65280 >> 2 * (g16(1193) & 3) & 255);
    sg8(1209, ~g8(1207) & pattern);
    sg8(1208, 255 >> 2 * ((g16(1197) & 3) + 1) & 255);
    sg8(1210, ~g8(1208) & pattern);
    sg16(2277, CGA_STRIDE);
    sg16(2283, g16(1197) - g16(1193) + 1);
    sg16(2281, g16(2283) >> 2);
    let left2 = g8(1201), right2 = g8(1202);
    if (s162(g16(2281)) <= 0) {
      if (!left2 && !right2) return;
      if (left2 && right2) {
        if ((g16(1197) >> 2) - (g16(1193) >> 2) !== 0) {
          sg16(2277, g16(2277) - 2);
        } else {
          sg16(2277, g16(2277) - 1);
          const keep = ~g8(1207) & ~g8(1208) & 255;
          sg8(1210, pattern & keep);
          sg8(1208, ~keep);
          sg8(1201, 0);
        }
      } else {
        sg16(2277, g16(2277) - 1);
      }
    } else {
      sg16(2277, g16(2277) - g16(2281));
      if (left2 && right2) {
        sg8(49508, 4 - (g16(1193) & 3) & 3);
        if (sx84(((g16(1197) & 3) + 1) % 4 + g8(49508)) > 3) {
          sg16(2281, g16(2281) - 1);
          sg16(2277, g16(2277) + 1);
        }
        sg16(2277, g16(2277) - 2);
      } else if (left2 || right2) {
        sg16(2277, g16(2277) - 1);
      }
    }
    left2 = g8(1201);
    right2 = g8(1202);
    let rows = g16(931);
    const base = buffer * 16;
    const put = (at, v) => vm.mem.w8(base + at, v);
    for (; ; ) {
      if (left2) {
        put(di, g8(1207) & vm.mem.r8(base + di) | g8(1209));
        di = u164(di + 1);
      }
      for (let k = 0, count = g16(2281); k < count; k++) {
        put(di, pattern);
        di = u164(di + 1);
      }
      if (right2) {
        put(di, g8(1208) & vm.mem.r8(base + di) | g8(1210));
        di = u164(di + 1);
      }
      rows = u164(rows - 1);
      if (rows === 0) return;
      di = _cga_next_line(di, g16(2277));
    }
  }
  function cga_copy_to_screen(vm) {
    const g16 = (o) => vm.g16(o);
    let si = u164(CGA_STRIDE * u164(s162(g16(1177)) >> 1) + (g16(1175) >> 2));
    if (g16(1177) & 1) si ^= CGA_BANK;
    let di = si;
    const src = g16(1023) * 16, dst = 47104 * 16;
    let lines = u164(g16(1181) - g16(1177) + 1);
    const words2 = g16(1183);
    const step = u164(CGA_STRIDE - 2 * words2);
    for (; ; ) {
      for (let k = 0; k < words2; k++) {
        vm.mem.w16(dst + di, vm.mem.r16(src + si));
        si = u164(si + 2);
        di = u164(di + 2);
      }
      lines = u164(lines - 1);
      if (lines === 0) return;
      si = u164(si + step) ^ CGA_BANK;
      di = u164(di + step) ^ CGA_BANK;
      if (si & CGA_BANK) {
        si = u164(si - CGA_STRIDE);
        di = u164(di - CGA_STRIDE);
      }
    }
  }
  function box(vm) {
    if (vm.evaluate() === SKIP || vm.evaluate_keep() === SKIP) return void 0;
    const item = u164(vm.g16(POOL) + vm.g16(1127));
    set_n16(vm, item, 10, CS >> 4);
    set_n16(vm, item, 8, 21102);
    set_n16(vm, item, 12, vm.g16(1037));
    set_n16(vm, item, 14, vm.g16(1039));
    set_n16(vm, item, 16, 0);
    set_n8(vm, item, 34, 0);
    let colour = vm.g8(1041);
    if (vm.g8(1058) === 0) colour &= 3;
    vm.sg8(21107, colour);
    let dx = vm.dx, cx = vm.cx;
    vm.sg16(1037, vm.g16(1037) + dx);
    vm.sg16(1039, vm.g16(1039) + cx);
    if (dx & 32768) {
      set_n16(vm, item, 12, n16(vm, item, 12) + dx);
      dx = u164(-dx);
    }
    if (cx & 32768) {
      set_n16(vm, item, 14, n16(vm, item, 14) + cx);
      cx = u164(-cx);
    }
    vm.sg16(21108, dx);
    vm.sg16(21110, cx);
    let x0 = n16(vm, item, 12);
    const y0 = n16(vm, item, 14);
    const x1 = u164(dx + x0) | 15, y1 = u164(cx + y0);
    x0 &= 65520;
    for (const base of [1175, 1213]) {
      [x0, y0, x1, y1].forEach((v, k) => vm.sg16(base + 2 * k, v));
    }
    vm.sg16(1183, s162(u164(x1 - x0 + 1)) >> 1);
    if (vm.g8(1058) === 0) {
      cga_draw_fill(vm, item);
      cga_copy_to_screen(vm);
    }
    [vm.dx, vm.cx] = [dx, cx];
  }
  statement(124)(box);
  statement(125)((vm) => {
    if (vm.evaluate() !== SKIP) vm.sg8(1041, vm.dx);
  });
  statement(128)((vm) => {
    if (vm.evaluate() !== SKIP) vm.sg8(1042, vm.dx);
  });
  function pen_to(vm) {
    for (const a of [1037, 1039]) {
      if (vm.evaluate() === SKIP) return void 0;
      vm.sg16(a, vm.dx);
    }
  }
  statement(126)(pen_to);
  function pen_by(vm) {
    for (const a of [1037, 1039]) {
      if (vm.evaluate() === SKIP) return void 0;
      vm.sg16(a, vm.g16(a) + vm.dx);
    }
  }
  statement(127)(pen_by);
  function pointer_image(vm) {
    vm.sg8(SOURCE, 0);
    if (vm.evaluate() === SKIP) return void 0;
    const [seg, entry] = graphic_entry(vm, vm.dx);
    vm.sg16(941, entry);
    vm.sg16(943, seg);
    const [rseg, roff] = graphic_record(vm, vm.dx);
    vm.sg16(937, roff);
    vm.sg16(939, rseg);
    const item = u164(vm.g16(POOL) + vm.g16(1129));
    set_n16(vm, item, 8, vm.g16(941));
    set_n16(vm, item, 10, vm.g16(943));
  }
  statement(135)(pointer_image);
  function _palette_from_record(vm) {
    if (vm.g8(1058)) {
      const [seg, off, cx] = graphic_record(vm, vm.dx);
      vm.cx = cx;
      if (vm.mem.r8(seg * 16 + off) === 254) load_palette_record(vm, seg * 16 + off);
    }
    vm.sg8(1137, 0);
  }
  function palette(vm) {
    vm.sg8(SOURCE, 0);
    if (vm.evaluate() === SKIP) return void 0;
    if (vm.dx & 32768) {
      vm.sg8(1137, 0);
      return void 0;
    }
    _palette_from_record(vm);
  }
  statement(104)(palette);
  function palette_record(vm) {
    vm.sg8(SOURCE, 0);
    if (vm.evaluate() === SKIP || vm.evaluate_keep() === SKIP) return void 0;
    _palette_from_record(vm);
  }
  statement(190)(palette_record);
  function palette_entry(vm) {
    if (vm.evaluate() === SKIP || vm.evaluate_keep() === SKIP) return void 0;
    if (vm.g8(1059) === 1) {
      vm.dx = u164(vm.dx * 2);
      vm.cx = (vm.cx & 255) << 8 | vm.cx >> 8;
      vm.sg16(u164(PALETTE + vm.dx), vm.cx);
      program_palette(vm);
    }
  }
  statement(105)(palette_entry);
  function base_palette(vm) {
    if (vm.evaluate_keep() === SKIP) return void 0;
    if (vm.g8(1059) && vm.g8(1137) === 0) {
      for (let k = 0; k < 32; k++) vm.sg8(PALETTE + k, vm.g8(BASE_PALETTE + k));
      program_palette(vm);
    }
    vm.sg8(1137, 0);
  }
  statement(188)(base_palette);
  function palette_lock(vm) {
    if (vm.evaluate() === SKIP) return void 0;
    vm.sg8(1137, vm.dx);
    vm.sg8(1138, 1);
  }
  statement(215)(palette_lock);
  register_module("ops_view", ops_view_exports);

  // ../../work/legacy/engine/ops_search.js
  var ops_search_exports = {};
  __export(ops_search_exports, {
    DISTANCES: () => DISTANCES,
    RESULTS: () => RESULTS2,
    STACK_LEVELS: () => STACK_LEVELS,
    _above: () => _above,
    _add32: () => _add32,
    _ahead_query: () => _ahead_query,
    _box_coordinates: () => _box_coordinates,
    _by_class: () => _by_class,
    _by_kind: () => _by_kind,
    _by_mask: () => _by_mask,
    _collect: () => _collect,
    _mask_group: () => _mask_group,
    _nearest: () => _nearest,
    _normalize: () => _normalize,
    _objects: () => _objects,
    _other_group: () => _other_group,
    _other_leaf: () => _other_leaf,
    _own_group: () => _own_group,
    _own_leaf: () => _own_leaf,
    _point_query: () => _point_query,
    _query: () => _query,
    _r16: () => _r16,
    _r8: () => _r8,
    _radius: () => _radius,
    _shape_query: () => _shape_query,
    _signed32: () => _signed32,
    _sort_pair: () => _sort_pair,
    _within: () => _within,
    all_objects: () => all_objects,
    box_entry: () => box_entry2,
    box_table: () => box_table,
    box_table_short: () => box_table_short,
    collision_search: () => collision_search,
    distance_test: () => distance_test,
    find_by_class: () => find_by_class,
    find_by_kind: () => find_by_kind,
    find_by_mask: () => find_by_mask,
    mask_test: () => mask_test,
    move_by_shape: () => move_by_shape,
    query_here: () => query_here,
    shape_offset: () => shape_offset,
    sort_results: () => sort_results,
    sx8: () => sx85,
    u16: () => u165
  });
  var RESULTS2 = 2410;
  var DISTANCES = 3948;
  var STACK_LEVELS = 100;
  function u165(v) {
    return v & 65535;
  }
  function sx85(v) {
    v &= 255;
    return v >= 128 ? v - 256 : v;
  }
  function _r8(vm, seg, off) {
    return vm.mem.r8(seg * 16 + u165(off));
  }
  function _r16(vm, seg, off) {
    return vm.mem.r16(seg * 16 + u165(off));
  }
  function* _objects(vm) {
    const table = vm.g16(1097);
    let h = 0;
    for (; ; ) {
      yield [h, vm.g16(u165(table + h))];
      h = vm.g16(u165(table + h + 4));
      if (h === 0) return;
    }
  }
  function _normalize(seg, off, high) {
    high = u165(high);
    const para = ((high & 255) << 8 | high >> 8) << 4 & 65535;
    return [u165(seg + para + (off >> 4)), off & 15];
  }
  function _add32(seg, off, low, high) {
    const s = off + low;
    if (s > 65535) high += 1;
    return _normalize(seg, s & 65535, high);
  }
  function box_table_short(vm, rec) {
    const seg = rec16(vm, rec, -18);
    let off = rec16(vm, rec, -20);
    off = u165(off + _r16(vm, seg, off + 14));
    return _add32(seg, off, _r16(vm, seg, off + 6), _r16(vm, seg, off + 8));
  }
  function box_table(vm, rec) {
    let seg = rec16(vm, rec, -18), off = rec16(vm, rec, -20);
    [seg, off] = _add32(seg, off, _r16(vm, seg, off + 14), _r16(vm, seg, off + 16));
    return _add32(seg, off, _r16(vm, seg, off + 6), _r16(vm, seg, off + 8));
  }
  function box_entry2(vm, seg, table, index) {
    return u165(table + _r16(vm, seg, table + 2 * index));
  }
  function shape_offset(vm) {
    if (vm.evaluate() === SKIP) return [vm.mem.r8(vm.lin() - 1), vm.bx, vm.cx];
    const [seg, table] = box_table(vm, vm.bp);
    vm.dx = u165(2 * vm.dx);
    const si = u165(table + _r16(vm, seg, table + vm.dx));
    const t = _r8(vm, seg, si);
    let x, y, z;
    if (t === 0) {
      const b = [];
      for (let k = 4; k < 10; k++) b.push(sx85(_r8(vm, seg, si + k)));
      const half = b.slice(3).map((v) => v >> 1);
      [x, y, z] = [0, 1, 2].map((k) => b[k] + half[k]);
      vm.dx = u165(half[2]);
    } else if (t & 128) {
      throw new FatalError(20, "shape offset of a group (0x3ab0)");
    } else if (t === 1) {
      const w = [];
      for (let k = 4; k < 16; k += 2) w.push(_r16(vm, seg, si + k));
      const half = w.slice(3).map((v) => s16(v) >> 1);
      [x, y, z] = [0, 1, 2].map((k) => w[k] + half[k]);
      vm.dx = u165(half[2]);
    } else {
      [x, y, z] = [2, 4, 6].map((k) => _r16(vm, seg, si + k));
    }
    if (sx85(vm.o8(-46)) >= 21 && vm.o8(-3)) x = -x;
    return [u165(x), u165(y), u165(z)];
  }
  function move_by_shape(vm) {
    const cx = vm.cx;
    const r = shape_offset(vm);
    [0, 2, 4].forEach((off, k) => vm.so16(off, vm.o16(off) + r[k]));
    vm.cx = cx;
  }
  statement(162)(move_by_shape);
  function _sort_pair(vm, g, v) {
    if (!(s16(vm.g16(g)) > s16(v))) {
      const old = vm.g16(g);
      vm.sg16(g, v);
      v = old;
    }
    return v;
  }
  function _box_coordinates(vm, w, seg, si, mirror, x0, y0, z0) {
    const c = [];
    if ((w & 255) === 0) {
      for (let k = 0; k < 6; k++) c.push(sx85(_r8(vm, seg, si + k)));
    } else {
      for (let k = 0; k < 6; k++) c.push(_r16(vm, seg, si + 2 * k));
    }
    let bx = c[0], cx = c[1], dx = c[2];
    if (mirror) bx = -bx;
    bx = u165(bx + x0);
    cx = u165(cx + y0);
    dx = u165(dx + z0);
    [921, 923, 925].forEach((g, k) => vm.sg16(g, c[3 + k]));
    if (mirror) vm.sg16(921, -vm.g16(921));
    for (const [g, v] of [[921, bx], [923, cx], [925, dx]]) vm.sg16(g, vm.g16(g) + v);
    return [bx, cx, dx];
  }
  function _own_leaf(vm, w, seg, si, other) {
    si = u165(si + 2);
    const t = w & 255;
    if (t > 1) return false;
    if (t === 0) vm.sg16(927, w);
    let [bx, cx, dx] = _box_coordinates(
      vm,
      w,
      seg,
      si,
      vm.g8(1259),
      vm.g16(1253),
      vm.g16(1255),
      vm.g16(1257)
    );
    cx = _sort_pair(vm, 923, cx);
    dx = _sort_pair(vm, 925, dx);
    bx = _sort_pair(vm, 921, bx);
    for (const [g, v] of [
      [1283, bx],
      [1285, cx],
      [1287, dx],
      [1289, vm.g16(921)],
      [1291, vm.g16(923)],
      [1293, vm.g16(925)]
    ]) {
      vm.sg16(g, v);
    }
    const [seg2, off2] = other;
    const w2 = _r16(vm, seg2, off2);
    if (w2 & 128) return _other_group(vm, seg2, u165(off2 + 2), w2 >> 8, 0);
    return _other_leaf(vm, w2, seg2, u165(off2 + 2));
  }
  function _own_group(vm, seg, si, count, other, depth) {
    if (depth > STACK_LEVELS) throw new OriginalCrash("collision search: nested box groups overflow the machine stack");
    for (let i = 0; i < count; i++) {
      const idx = _r16(vm, seg, si);
      si = u165(si + 2);
      if (idx & 32768) continue;
      const seg1 = vm.g16(1277), table = vm.g16(1275);
      const off = box_entry2(vm, seg1, table, idx);
      const w = _r16(vm, seg1, off);
      let hit;
      if (w & 128) {
        hit = _own_group(vm, seg1, u165(off + 2), w >> 8, other, depth + 1);
      } else {
        hit = _own_leaf(vm, w, seg1, u165(off + 2), other);
      }
      if (hit) return true;
    }
    return false;
  }
  function _other_leaf(vm, w, seg, si) {
    const rec = vm.g16(937), rseg = vm.g16(939);
    const t = w & 255;
    if (t > 1) return false;
    const mask = _r16(vm, seg, si) & vm.g16(1263);
    if (mask === 0) return false;
    if (t === 0) vm.sg16(927, mask);
    const pos = [0, 2, 4].map((k) => _r16(vm, rseg, rec + k));
    let [bx, cx, dx] = _box_coordinates(vm, w, seg, u165(si + 2), _r8(vm, rseg, rec - 3), ...pos);
    cx = _sort_pair(vm, 923, cx);
    if (s16(vm.g16(923)) < s16(vm.g16(1285)) || s16(cx) > s16(vm.g16(1291))) return false;
    dx = _sort_pair(vm, 925, dx);
    if (s16(vm.g16(925)) < s16(vm.g16(1287)) || s16(dx) > s16(vm.g16(1293))) return false;
    bx = _sort_pair(vm, 921, bx);
    if (s16(vm.g16(921)) < s16(vm.g16(1283)) || s16(bx) > s16(vm.g16(1289))) return false;
    return true;
  }
  function _other_group(vm, seg, si, count, depth) {
    if (depth > STACK_LEVELS) throw new OriginalCrash("collision search: nested box groups overflow the machine stack");
    for (let i = 0; i < count; i++) {
      const idx = _r16(vm, seg, si);
      si = u165(si + 2);
      if (idx & 32768) continue;
      const seg2 = vm.g16(1281), table = vm.g16(1279);
      const off = box_entry2(vm, seg2, table, idx);
      const w = _r16(vm, seg2, off);
      let hit;
      if (w & 128) {
        hit = _other_group(vm, seg2, u165(off + 2), w >> 8, depth + 1);
      } else {
        hit = _other_leaf(vm, w, seg2, u165(off + 2));
      }
      if (hit) return true;
    }
    return false;
  }
  function collision_search(vm) {
    vm.sg16(1273, RESULTS2);
    const own = vm.g16(1261);
    if (!(own & 32768)) {
      const [seg, table] = box_table_short(vm, vm.bp);
      vm.sg16(1275, table);
      vm.sg16(1277, seg);
      const own_off = box_entry2(vm, seg, table, own);
      vm.sg16(957, own_off);
      vm.sg16(959, seg);
      for (const [h, rec] of _objects(vm)) {
        if (rec16(vm, rec, 6) !== vm.o16(6)) continue;
        const box2 = rec16(vm, rec, -26);
        if (box2 & 32768 || rec === vm.bp) continue;
        vm.sg16(937, rec);
        vm.sg16(939, vm.es);
        const [seg2, table2] = box_table_short(vm, rec);
        vm.sg16(1279, table2);
        vm.sg16(1281, seg2);
        const other = [seg2, box_entry2(vm, seg2, table2, box2)];
        const w = _r16(vm, seg, own_off);
        let hit;
        if (w & 128) {
          hit = _own_group(vm, seg, u165(own_off + 2), w >> 8, other, 0);
        } else {
          hit = _own_leaf(vm, w, seg, u165(own_off + 2), other);
        }
        if (!hit) continue;
        vm.sg16(vm.g16(1273), h);
        vm.sg16(1273, vm.g16(1273) + 2);
        if (vm.g8(1295) === 0) break;
      }
    }
    vm.sg16(vm.g16(1273), 65535);
    vm.sg16(1273, vm.g16(1273) + 2);
  }
  function _query(vm, box2) {
    if (vm.evaluate() === SKIP) return null;
    vm.sg16(1263, vm.dx);
    if (box2) {
      if (vm.evaluate() === SKIP) return null;
      vm.sg16(1261, vm.dx);
    } else {
      vm.sg16(1261, vm.o16(-26));
    }
    collision_search(vm);
    return first_result(vm);
  }
  function _point_query(relative, box2) {
    return function h(vm) {
      vm.sg8(1259, vm.o8(-3));
      const globals = [1253, 1255, 1257];
      for (let k = 0; k < 3; k++) {
        if (vm.evaluate() === SKIP) return null;
        if (relative) vm.dx = u165(vm.dx + vm.o16(2 * k));
        vm.sg16(globals[k], vm.dx);
      }
      return _query(vm, box2);
    };
  }
  statement(83)(_point_query(true, false));
  statement(84)(_point_query(false, false));
  statement(85)(_point_query(true, true));
  statement(86)(_point_query(false, true));
  function _ahead_query(box2) {
    return function h(vm) {
      vm.sg8(1259, vm.o8(-3));
      [1253, 1255, 1257].forEach((g, k) => vm.sg16(g, vm.o16(2 * k) + sx85(vm.o8(9 + k))));
      return _query(vm, box2);
    };
  }
  statement(142)(_ahead_query(false));
  statement(143)(_ahead_query(true));
  function _shape_query(box2) {
    return function h(vm) {
      vm.sg8(1259, vm.o8(-3));
      const r = shape_offset(vm);
      [1253, 1255, 1257].forEach((g, k) => vm.sg16(g, r[k] + vm.o16(2 * k)));
      return _query(vm, box2);
    };
  }
  statement(163)(_shape_query(false));
  statement(164)(_shape_query(true));
  function query_here(vm) {
    vm.sg8(1259, vm.o8(-3));
    [1253, 1255, 1257].forEach((g, k) => vm.sg16(g, vm.o16(2 * k)));
    return _query(vm, true);
  }
  statement(165)(query_here);
  function mask_test(vm, rec) {
    const box2 = rec16(vm, rec, -26);
    if (box2 & 32768 || rec === vm.bp) return false;
    const [seg, table] = box_table(vm, rec);
    const di = box_entry2(vm, seg, table, box2);
    const w = _r16(vm, seg, di);
    if (w & 128) return _mask_group(vm, seg, table, u165(di + 2), w >> 8, 0);
    return (_r16(vm, seg, di + 2) & vm.g16(1263)) !== 0;
  }
  function _mask_group(vm, seg, table, di, count, depth) {
    if (depth > STACK_LEVELS) throw new OriginalCrash("mask test 0x40f8: nested box groups overflow the machine stack");
    if (count === 0) return false;
    let dl = count;
    for (; ; ) {
      dl = dl - 1 & 255;
      const idx = _r16(vm, seg, di);
      di = u165(di + 2);
      if (!(idx & 32768)) {
        const child = box_entry2(vm, seg, table, idx);
        const w = _r16(vm, seg, child);
        let hit;
        if (!(w & 32768)) {
          hit = _mask_group(vm, seg, table, u165(child + 2), w >> 8, depth + 1);
        } else {
          hit = (_r16(vm, seg, child + 2) & vm.g16(1263)) !== 0;
        }
        if (hit) return true;
      }
      if (dl === 255) return false;
    }
  }
  function _signed32(v) {
    return v | 0;
  }
  function _above(a, b) {
    const ah = s16(a >>> 16), bh = s16(b >>> 16);
    return ah > bh || ah === bh && (a & 65535) > (b & 65535);
  }
  function _g32(vm, lo, hi) {
    return vm.g16(lo) + vm.g16(hi) * 65536;
  }
  function distance_test(vm, rec) {
    const d = [];
    for (const [off, g] of [[0, 915], [2, 917], [4, 919]]) {
      const v = u165(rec16(vm, rec, off) - vm.o16(off));
      vm.sg16(g, v);
      d.push(s16(v));
    }
    const d2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] >>> 0;
    vm.sg16(937, d2);
    vm.sg16(939, d2 >>> 16);
    const r2 = _g32(vm, 1267, 1269);
    if (_above(d2, r2)) return false;
    if (vm.g8(1265) === 0) return true;
    let sum = 0;
    for (let k2 = 0; k2 < 3; k2++) sum += sx85(vm.o8(9 + k2)) * d[k2];
    const dot = sum >>> 0;
    vm.sg16(921, dot);
    vm.sg16(923, dot >>> 16);
    const k = vm.g16(1271);
    const low = (dot & 65535) * k;
    vm.sg16(925, low);
    vm.sg16(927, Math.floor(low / 65536) + (dot >>> 16) * k);
    const front = _g32(vm, 925, 927);
    return !_above(d2, front);
  }
  function sort_results(vm, cx, dx) {
    dx = u165(dx - 4);
    cx = u165(cx - 4);
    const bx = u165(dx - DISTANCES);
    if (bx === 0) return;
    if (bx & 32768) {
      throw new OriginalCrash("sort 0x42e6 of an empty collect-all result overwrites the engine code");
    }
    vm.sg16(919, (bx >> 2) - 1);
    vm.sg16(913, cx);
    vm.sg16(915, dx);
    const g = (off) => vm.g16(off), sg = (off, v) => vm.sg16(off, v);
    for (; ; ) {
      let si = g(913), di = g(915), n = g(919);
      let swapped = false;
      for (; ; ) {
        si = u165(si - 2);
        const hi = g(u165(di + 2)), lo = g(di);
        di = u165(di - 4);
        if (s16(hi) < s16(g(u165(di + 2))) || hi === g(u165(di + 2)) && lo < g(di)) {
          const prev_hi = g(u165(di + 2)), prev_lo = g(di);
          sg(u165(di + 2), hi);
          sg(di, lo);
          sg(u165(di + 6), prev_hi);
          sg(u165(di + 4), prev_lo);
          const a = g(si), b = g(u165(si + 2));
          sg(si, b);
          sg(u165(si + 2), a);
          swapped = true;
        }
        n = u165(n - 1);
        if (n === 65535) break;
      }
      if (!swapped) return;
    }
  }
  function _nearest(vm, accept) {
    let cx = RESULTS2, dx = DISTANCES;
    if (vm.g8(1295) === 0) {
      vm.sg16(dx, 65535);
      vm.sg16(dx + 2, 32767);
      dx += 4;
      vm.sg16(cx, 65535);
      cx += 2;
    }
    for (const [h, rec] of _objects(vm)) {
      if (!accept(rec, dx)) continue;
      if (vm.g8(1295) === 0) {
        const best = _g32(vm, u165(dx - 4), u165(dx - 2));
        const d2 = _g32(vm, 937, 939);
        if (!_above(best, d2)) continue;
        cx -= 2;
        dx -= 4;
      }
      vm.sg16(dx, vm.g16(937));
      vm.sg16(dx + 2, vm.g16(939));
      dx += 4;
      vm.sg16(cx, h);
      cx += 2;
    }
    vm.sg16(cx, 65535);
    cx += 2;
    if (vm.g8(1295)) sort_results(vm, cx, dx);
    vm.sg8(1295, 0);
    vm.cx = cx;
    return first_result(vm);
  }
  function _radius(vm, front) {
    vm.sg8(1265, front ? 1 : 0);
    if (vm.evaluate() === SKIP) return SKIP;
    const r2 = vm.dx * vm.dx;
    vm.sg16(1267, r2);
    vm.sg16(1269, r2 >>> 16);
    vm.dx = r2 >>> 16;
    if (front) {
      if (vm.evaluate() === SKIP) return SKIP;
      vm.sg16(1271, vm.dx);
    }
    return null;
  }
  function _by_mask(front) {
    return function h(vm) {
      if (_radius(vm, front) === SKIP) return null;
      if (vm.evaluate() === SKIP) return null;
      vm.sg8(1263, vm.dx);
      const accept = (rec, _dx) => rec16(vm, rec, 6) === vm.o16(6) && mask_test(vm, rec) && distance_test(vm, rec);
      return _nearest(vm, accept);
    };
  }
  statement(91)(_by_mask(false));
  statement(94)(_by_mask(true));
  function _by_class(front) {
    return function h(vm) {
      if (_radius(vm, front) === SKIP) return null;
      vm.dx = vm.fetch16();
      vm.sg16(929, vm.dx);
      const accept = (rec, _dx) => vm.g16(929) === rec16(vm, rec, -16) && rec16(vm, rec, 6) === vm.o16(6) && rec !== vm.bp && distance_test(vm, rec);
      return _nearest(vm, accept);
    };
  }
  statement(90)(_by_class(false));
  statement(93)(_by_class(true));
  function _by_kind(front) {
    return function h(vm) {
      if (_radius(vm, front) === SKIP) return null;
      vm.dx = vm.fetch16();
      const accept = (rec, dx) => (dx & 255) === rec8(vm, rec, 12) && rec16(vm, rec, 6) === vm.o16(6) && rec !== vm.bp && distance_test(vm, rec);
      return _nearest(vm, accept);
    };
  }
  statement(203)(_by_kind(false));
  statement(204)(_by_kind(true));
  function _within(front) {
    return function h(vm) {
      if (_radius(vm, front) === SKIP) return null;
      if (vm.evaluate() === SKIP) return null;
      let cx = RESULTS2;
      const handle = vm.dx;
      const rec = vm.g16(u165(vm.g16(1097) + handle));
      if (rec16(vm, rec, 6) === vm.o16(6) && distance_test(vm, rec)) {
        vm.sg16(cx, handle);
        cx += 2;
      }
      vm.sg16(cx, 65535);
      vm.sg8(1295, 0);
      vm.cx = cx;
      return first_result(vm);
    };
  }
  statement(89)(_within(false));
  statement(92)(_within(true));
  function _collect(vm, accept) {
    let cx = RESULTS2;
    for (const [h, rec] of _objects(vm)) {
      if (!accept(rec)) continue;
      vm.sg16(cx, h);
      cx += 2;
      if (vm.g8(1295) === 0) break;
    }
    vm.sg16(cx, 65535);
    vm.sg8(1295, 0);
    vm.cx = cx;
    return first_result(vm);
  }
  function find_by_mask(vm) {
    if (vm.evaluate() === SKIP) return null;
    vm.sg8(1263, vm.dx);
    return _collect(vm, (rec) => mask_test(vm, rec));
  }
  statement(147)(find_by_mask);
  function find_by_class(vm) {
    vm.dx = vm.fetch16();
    return _collect(vm, (rec) => vm.dx === rec16(vm, rec, -16) && rec !== vm.bp);
  }
  statement(148)(find_by_class);
  function find_by_kind(vm) {
    if (vm.evaluate() === SKIP) return null;
    return _collect(vm, (rec) => (vm.dx & 255) === rec8(vm, rec, 12) && rec !== vm.bp);
  }
  statement(202)(find_by_kind);
  function all_objects(vm) {
    const table = vm.g16(1097);
    let di = RESULTS2;
    let h = 0;
    for (; ; ) {
      h = vm.g16(u165(table + h + 4));
      if (h === 0) break;
      vm.sg16(di, h);
      di += 2;
    }
    vm.sg16(di, 65535);
    vm.sg8(1295, 0);
    return first_result(vm);
  }
  statement(156)(all_objects);
  register_module("ops_search", ops_search_exports);

  // ../../work/legacy/engine/ops_io.js
  var ops_io_exports = {};
  __export(ops_io_exports, {
    CHANNELS: () => CHANNELS,
    CODE_SEG: () => CODE_SEG,
    DEVICE_DIVISORS: () => DEVICE_DIVISORS,
    DEVICE_HANDLER: () => DEVICE_HANDLER,
    DIV_KEEPS_FLAGS: () => DIV_KEEPS_FLAGS,
    DosFile: () => DosFile2,
    InputNeeded: () => InputNeeded,
    Mouse: () => Mouse,
    OLD_TIMER: () => OLD_TIMER,
    PIT_STEP: () => PIT_STEP,
    PLAYER: () => PLAYER,
    PLAYER_END: () => PLAYER_END,
    PLAYER_OUTPUT: () => PLAYER_OUTPUT,
    PLAYER_SIZE: () => PLAYER_SIZE,
    SPEAKER_PATTERNS: () => SPEAKER_PATTERNS,
    _check: () => _check,
    _echo: () => _echo,
    _evaluations: () => _evaluations,
    _existing: () => _existing,
    _fade_step: () => _fade_step,
    _far_add: () => _far_add,
    _files: () => _files,
    _find: () => _find,
    _inline_name: () => _inline_name,
    _input: () => _input,
    _is_word_array: () => _is_word_array,
    _line_available: () => _line_available,
    _mouse: () => _mouse,
    _music: () => _music,
    _new_handle: () => _new_handle,
    _play_sound: () => _play_sound,
    _pointer_item: () => _pointer_item,
    _set_timer_vector: () => _set_timer_vector,
    _sound_slot: () => _sound_slot,
    _swap_words: () => _swap_words,
    _tone_request: () => _tone_request,
    _two_values: () => _two_values,
    close_file: () => close_file,
    cpu_speed: () => cpu_speed2,
    create_empty: () => create_empty,
    create_file: () => create_file,
    delete_file: () => delete_file,
    device_play: () => device_play,
    device_stop: () => device_stop,
    dos_close: () => dos_close,
    dos_create: () => dos_create,
    dos_delete: () => dos_delete,
    dos_find_first: () => dos_find_first,
    dos_name: () => dos_name,
    dos_open: () => dos_open,
    dos_read: () => dos_read,
    dos_seek: () => dos_seek,
    dos_write: () => dos_write,
    driver_call: () => driver_call,
    driver_read: () => driver_read,
    evaluate_for_effect: () => evaluate_for_effect,
    evaluate_swapped: () => evaluate_swapped,
    far16: () => far16,
    far8: () => far8,
    fatal_error: () => fatal_error,
    format_number: () => format_number2,
    hide_pointer: () => hide_pointer,
    log_sound: () => log_sound,
    match_file_pattern: () => match_file_pattern,
    mouse_registers: () => mouse_registers,
    mouse_set_position: () => mouse_set_position,
    music_parameter: () => music_parameter,
    music_stop: () => music_stop,
    music_volume: () => music_volume,
    noise: () => noise,
    open_file: () => open_file2,
    open_file_routine: () => open_file_routine,
    own_graphics: () => own_graphics,
    parse_number: () => parse_number,
    pit_byte: () => pit_byte,
    play_block: () => play_block,
    preserving_registers: () => preserving_registers,
    read_block: () => read_block,
    read_key: () => read_key,
    read_line: () => read_line,
    read_mouse: () => read_mouse,
    read_word: () => read_word,
    sample_finished: () => sample_finished,
    save_dir: () => save_dir2,
    set_mouse: () => set_mouse,
    show_pointer: () => show_pointer,
    sound_block: () => sound_block,
    sound_stub: () => sound_stub,
    speaker_play: () => speaker_play,
    speaker_stop: () => speaker_stop,
    start_sample: () => start_sample,
    start_tone: () => start_tone,
    stop_sample: () => stop_sample,
    swap16: () => swap16,
    sx8: () => sx86,
    tone_fade: () => tone_fade,
    tone_slide: () => tone_slide,
    two_discarded: () => two_discarded,
    u16: () => u166,
    unused_414: () => unused_414,
    unused_field: () => unused_field,
    wait_sample_end: () => wait_sample_end,
    write_block: () => write_block,
    write_string: () => write_string,
    write_word: () => write_word
  });
  var CODE_SEG = CS >> 4;
  function u166(v) {
    return v & 65535;
  }
  function sx86(v) {
    v &= 255;
    return v >= 128 ? v - 256 : v;
  }
  function far8(vm, seg, off) {
    return vm.mem.r8(seg * 16 + u166(off));
  }
  function far16(vm, seg, off) {
    return vm.mem.r16(seg * 16 + u166(off));
  }
  function log_sound(vm, event, fields = {}) {
    if (vm.sound_log === void 0) vm.sound_log = [];
    fields.event = event;
    vm.sound_log.push(fields);
  }
  function _evaluations(vm, count) {
    for (let k = 0; k < count; k++) {
      if (vm.evaluate() === SKIP) return false;
    }
    return true;
  }
  function preserving_registers(fn) {
    return function h(vm) {
      const saved = [vm.dx, vm.cx, vm.bx];
      try {
        return fn(vm);
      } finally {
        [vm.dx, vm.cx, vm.bx] = saved;
      }
    };
  }
  var PIT_STEP = 311;
  function pit_byte(vm) {
    const source = vm.pit_source ?? null;
    if (source !== null) return source() & 255;
    vm.pit_count = u166((vm.pit_count ?? 0) - PIT_STEP);
    return vm.pit_count & 255;
  }
  function cpu_speed2(vm) {
    const v = vm.g16(1304);
    const d = vm.g16(36);
    if (d === 2 || d === 128) return v;
    return Math.floor(u166(v * 2) / 3);
  }
  function _far_add(seg, off, lo, hi) {
    let total = off + lo;
    if (total > 65535) hi = u166(hi + 1);
    total &= 65535;
    const paragraphs = ((hi & 255) << 8 | hi >> 8) << 4 & 65535;
    return [u166(seg + paragraphs + (total >> 4)), total & 15];
  }
  function sound_block(vm, index) {
    const rec = vm.g8(1170) ? vm.g16(1139) : vm.bp;
    const p = vm.es * 16 + u166(rec - 20);
    let off = vm.mem.r16(p), seg = vm.mem.r16(p + 2);
    [seg, off] = _far_add(seg, off, far16(vm, seg, off + 14), far16(vm, seg, off + 16));
    [seg, off] = _far_add(seg, off, far16(vm, seg, off + 12), far16(vm, seg, off + 14));
    vm.dx = u166(4 * index);
    off = u166(off + vm.dx);
    [seg, off] = _far_add(seg, off, far16(vm, seg, off), far16(vm, seg, off + 2));
    return [seg, off];
  }
  var CHANNELS = [2303, 2317, 2331];
  var DIV_KEEPS_FLAGS = true;
  function start_tone(vm) {
    let di = CHANNELS[0];
    let low = sx86(vm.g8(di + 1));
    for (const ch of CHANNELS.slice(1)) {
      if (low > sx86(vm.g8(ch + 1))) {
        di = ch;
        low = sx86(vm.g8(ch + 1));
      }
    }
    const prio = vm.g8(1333);
    if (low > sx86(prio)) return;
    if (vm.g8(1396) && sx86(prio) >= sx86(vm.g8(1397))) stop_sample(vm);
    vm.sg8(di, 128);
    vm.sg8(di + 1, prio);
    vm.sg8(di + 2, vm.g8(1334));
    vm.sg16(di + 10, vm.g16(1337));
    vm.sg16(di + 12, vm.g16(1339));
    vm.sg8(di + 7, vm.g8(1341));
    vm.sg8(di + 6, 0);
    if (vm.g8(34784)) {
      vm.sg16(di + 8, vm.g16(1343));
    } else {
      vm.sg8(di + 9, vm.g16(1343));
    }
    vm.sg16(di + 4, vm.g16(1335));
    vm.sg8(di, 2);
    log_sound(vm, "tone", {
      channel: CHANNELS.indexOf(di),
      priority: sx86(prio),
      mode: vm.g8(1334),
      volume: vm.g8(1341),
      pitch: vm.g16(1337),
      duration: vm.g16(1335),
      pitch_step: s16(vm.g16(1339)),
      volume_step: s16(vm.g16(1343))
    });
  }
  var PLAYER = 35662;
  var PLAYER_SIZE = 106;
  var PLAYER_END = 36085;
  var PLAYER_OUTPUT = 32;
  var SPEAKER_PATTERNS = 35550;
  var DEVICE_DIVISORS = 36416;
  var DEVICE_HANDLER = 36870;
  var OLD_TIMER = 34810;
  function _set_timer_vector(vm, seg, off) {
    vm.mem.w16(32, off);
    vm.mem.w16(34, seg);
  }
  function start_sample(vm) {
    const prio = vm.g8(1333);
    for (const a of [2304, 2318, 2332, 1397]) {
      if (sx86(prio) < sx86(vm.g8(a))) return;
    }
    vm.sg8(1397, prio);
    vm.sg16(11441, 0);
    vm.sg16(1426, vm.g16(1406));
    vm.sg16(1428, vm.g16(1400));
    vm.sg8(1430, vm.g8(1399));
    vm.sg16(1422, vm.g16(1402));
    vm.sg16(1424, vm.g16(1404));
    let rate = vm.g8(1399);
    if (!(1 <= sx86(rate) && sx86(rate) <= 20)) rate = 10;
    vm.sg8(1399, rate);
    vm.sg8(1396, 1);
    const seg = vm.g16(1404), off = vm.g16(1402);
    let count = vm.g16(1400);
    let device;
    if (vm.g8(34784)) {
      device_play(vm);
      device = "sound device";
    } else {
      count = speaker_play(vm, seg, off, rate - 1, count);
      device = "speaker";
    }
    const length = vm.g16(1406);
    const data = [];
    for (let k = 128; k < Math.max(length, 128); k++) {
      const b = vm.mem.r8(seg * 16 + u166(off + k));
      if (b === 0) break;
      data.push(b);
    }
    log_sound(vm, "sample", {
      device,
      segment: seg,
      offset: off,
      length,
      rate,
      repeat: count,
      priority: sx86(prio),
      data: Uint8Array.from(data)
    });
  }
  function speaker_play(vm, seg, dx, bx, cx) {
    const template = vm.player_template ?? true;
    function put16(k, v) {
      vm.mem.w16(seg * 16 + u166(dx + k), u166(v));
    }
    function patch(k, v) {
      if (template) put16(k, v);
    }
    if (template) {
      for (let k = 0; k < PLAYER_SIZE; k += 2) put16(k, vm.g16(PLAYER + k));
    } else {
      vm.mem.w8(seg * 16 + u166(dx + 2), PLAYER_OUTPUT);
    }
    if (s16(cx) <= 0) cx = 32e3;
    vm.sg8(34787, 1);
    _set_timer_vector(vm, seg, dx);
    vm.mem.w8(seg * 16 + u166(dx + 3), vm.g8(SPEAKER_PATTERNS + bx));
    put16(96, cx);
    patch(23, dx + 2);
    patch(64, dx + 3);
    patch(80, dx + 12);
    patch(29, dx + 12);
    patch(73, dx + 96);
    patch(87, dx + 96);
    patch(38, dx + 100);
    patch(43, dx + 102);
    patch(52, dx + 102);
    put16(12, dx + 128);
    patch(82, dx + 128);
    patch(92, PLAYER_END);
    patch(94, CODE_SEG);
    const low = pit_byte(vm);
    put16(102, low | pit_byte(vm) << 8);
    put16(100, s16(cpu_speed2(vm)) > 100 ? 55 : 66);
    return cx;
  }
  function device_play(vm) {
    vm.sg8(36215, 255);
    vm.sg8(36214, 255);
    vm.sg16(36212, 65535);
    let low = pit_byte(vm);
    vm.sg16(1431, low | pit_byte(vm) << 8);
    low = pit_byte(vm);
    const start = low | pit_byte(vm) << 8;
    for (let n = 0; n < 1 << 16; n++) {
      low = pit_byte(vm);
      if (u166(start - (low | pit_byte(vm) << 8)) >= 2386) break;
    }
    _set_timer_vector(vm, CODE_SEG, DEVICE_HANDLER);
    vm.sg16(36412, u166(vm.g16(1402) + 128));
    vm.sg16(36414, vm.g16(1404));
    vm.sg16(1433, vm.g16(DEVICE_DIVISORS + 2 * vm.g8(1399)));
  }
  function speaker_stop(vm) {
    if (!vm.g8(34787)) return false;
    _set_timer_vector(vm, vm.g16(OLD_TIMER + 2), vm.g16(OLD_TIMER));
    vm.sg8(1396, 0);
    vm.sg8(1397, 0);
    vm.sg8(34787, 0);
    return true;
  }
  function device_stop(vm) {
    if (!vm.g8(1396)) return false;
    _set_timer_vector(vm, vm.g16(OLD_TIMER + 2), vm.g16(OLD_TIMER));
    vm.sg8(1396, 0);
    vm.sg8(1397, 0);
    return true;
  }
  function stop_sample(vm) {
    const stopped = vm.g8(34784) ? device_stop(vm) : speaker_stop(vm);
    if (stopped) log_sound(vm, "sample stop");
  }
  function sample_finished(vm) {
    if (!vm.g8(1396)) return;
    stop_sample(vm);
    if (vm.g8(1396)) throw new EngineHang("cs:[0x574] is set by the music stub and nothing clears it");
  }
  function wait_sample_end(vm) {
    sample_finished(vm);
  }
  function play_block(vm, seg, off) {
    if (vm.g8(1307)) return;
    const type = far8(vm, seg, off);
    if (type !== 1 && type !== 2) return;
    if (vm.g8(1399) === 0) vm.sg8(1399, far8(vm, seg, off + 1));
    vm.sg16(1406, u166(far16(vm, seg, off + 2) - 16));
    vm.sg16(1402, u166(off + 16));
    vm.sg16(1404, seg);
    start_sample(vm);
  }
  function _tone_request(vm) {
    for (const store2 of [
      () => vm.sg8(1333, vm.dx),
      () => vm.sg8(1341, vm.dx),
      () => vm.sg16(1337, vm.dx),
      () => vm.sg16(1335, vm.dx)
    ]) {
      if (vm.evaluate() === SKIP) return false;
      store2();
    }
    return true;
  }
  function _fade_step(vm) {
    const a = vm.g8(1341) << 8, b = vm.g16(1335);
    let q = floordiv(a, b);
    const r = floormod(a, b);
    if (DIV_KEEPS_FLAGS || q === 0) q = 1;
    vm.sg16(1343, -q);
    return r;
  }
  function tone_slide(vm) {
    if (!_tone_request(vm) || vm.dx === 0) return void 0;
    if (vm.evaluate() === SKIP) return void 0;
    vm.sg16(1339, vm.dx);
    vm.sg16(1343, 0);
    vm.sg8(1334, 1);
    start_tone(vm);
  }
  statement(107)(tone_slide);
  function noise(vm) {
    if (!_tone_request(vm) || vm.dx === 0) return void 0;
    vm.sg16(1339, 0);
    _fade_step(vm);
    vm.sg8(1334, 3);
    const v = u166(32767 - vm.g16(1337));
    const q = floordiv(v, 1638), r = floormod(v, 1638);
    const rate = Math.min(q + 1, 20);
    vm.cx = 1638;
    vm.dx = r;
    if (s16(vm.g16(1341)) < 80) return void 0;
    vm.sg16(935, vm.si);
    vm.sg8(1399, rate);
    vm.sg16(1400, 1);
    const ptr = s16(vm.g16(1341)) > 120 ? 1414 : 1418;
    play_block(vm, vm.g16(ptr + 2), vm.g16(ptr));
  }
  statement(108)(noise);
  function tone_fade(vm) {
    if (!_tone_request(vm) || vm.dx === 0) return void 0;
    vm.sg16(1339, 0);
    vm.dx = _fade_step(vm);
    vm.sg8(1334, 1);
    start_tone(vm);
  }
  statement(109)(tone_fade);
  function sound_stub(vm) {
    _evaluations(vm, 4);
  }
  statement(110)(sound_stub);
  function _play_sound(main) {
    return preserving_registers(function h(vm) {
      vm.sg8(1170, main ? 1 : 0);
      if (vm.evaluate() === SKIP) return void 0;
      const index = vm.dx;
      for (const store2 of [
        () => vm.sg8(1333, vm.dx),
        () => vm.sg8(1341, vm.dx),
        () => vm.sg16(1400, vm.dx),
        () => vm.sg8(1399, vm.dx)
      ]) {
        if (vm.evaluate() === SKIP) return void 0;
        store2();
      }
      vm.sg16(935, vm.si);
      const [seg, off] = sound_block(vm, index);
      play_block(vm, seg, off);
    });
  }
  statement(157)(_play_sound(false));
  statement(158)(_play_sound(true));
  function _music(main) {
    return function h(vm) {
      vm.sg8(1170, main ? 1 : 0);
      if (vm.evaluate() === SKIP) return void 0;
      const index = vm.dx;
      let [seg, off] = sound_block(vm, index);
      const type = far8(vm, seg, off);
      if (type !== 0 && type !== 3) {
        _evaluations(vm, 5);
        return void 0;
      }
      off = u166(off + 6);
      vm.sg16(1354, off);
      vm.sg16(1356, seg);
      for (const [target, size, bias] of [
        [1349, 1, 0],
        [1347, 1, 0],
        [1358, 2, 16],
        [1362, 2, 0],
        [1360, 2, 16]
      ]) {
        if (vm.evaluate() === SKIP) return void 0;
        vm.dx = u166(vm.dx + bias);
        if (size === 1) vm.sg8(target, vm.dx);
        else vm.sg16(target, vm.dx);
      }
      const kind = far8(vm, vm.g16(1356), vm.g16(1354) - 6);
      if (kind) vm.sg8(1396, 1);
      vm.sg8(1346, 1);
      vm.cx = vm.cx & 65280 | vm.g8(1349);
      log_sound(vm, "music", {
        kind,
        segment: seg,
        offset: u166(off - 6),
        sound: index,
        p545: vm.g8(1349),
        p543: vm.g8(1347),
        p54e: vm.g16(1358),
        p552: vm.g16(1362),
        p550: vm.g16(1360)
      });
    };
  }
  statement(149)(_music(false));
  statement(172)(_music(true));
  function music_stop(vm) {
    if (vm.evaluate() === SKIP) return void 0;
    vm.dx = u166(vm.dx + 16);
    vm.sg16(1360, vm.dx);
    vm.sg16(1358, 0);
    vm.sg16(1362, 1);
    vm.sg8(1396, 0);
    vm.sg8(1346, 0);
    log_sound(vm, "music stop");
  }
  statement(150)(music_stop);
  function music_parameter(vm) {
    if (vm.evaluate() === SKIP) return void 0;
    vm.sg16(34792, (vm.dx & 127) << 3);
  }
  statement(151)(music_parameter);
  function music_volume(vm) {
    if (vm.evaluate() === SKIP) return void 0;
    vm.sg8(1384, vm.dx);
    vm.sg8(1349, vm.dx);
  }
  statement(152)(music_volume);
  statement(161)(stop_sample);
  function _sound_slot(main) {
    return preserving_registers(function h(vm) {
      vm.sg8(1170, main ? 1 : 0);
      const values = [];
      for (let k2 = 0; k2 < 3; k2++) {
        if (vm.evaluate() === SKIP) return void 0;
        values.push(vm.dx);
      }
      const s = values[0], n = values[1];
      let p = values[2];
      vm.sg16(935, vm.si);
      let seg, off;
      if (n & 32768) {
        off = seg = p = 0;
      } else {
        [seg, off] = sound_block(vm, n);
        off += 12;
      }
      const k = (s & 31) * 8;
      vm.sg16(20066 + k, off);
      vm.sg16(20068 + k, seg);
      vm.sg16(20070 + k, p);
    });
  }
  statement(205)(_sound_slot(false));
  statement(206)(_sound_slot(true));
  var format_number2 = format_number;
  function _echo(vm, text2) {
    vm.stdout = (vm.stdout ?? "") + latin1(text2);
  }
  function fatal_error(vm, code) {
    const parts = [];
    vm.sg8(1057, 0);
    parts.push(cstring(vm, CS + 34300));
    parts.push(format_number2(vm, code, vm.g16(1235)));
    vm.sg8(1057, 0);
    parts.push(cstring(vm, CS + 34307));
    vm.sg8(1057, 0);
    parts.push(cstring(vm, CS + vm.g16(u166(34755 + 2 * code))));
    const text2 = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    let at = 0;
    for (const p of parts) {
      text2.set(p, at);
      at += p.length;
    }
    _echo(vm, text2);
    throw new FatalError(code, latin1(text2));
  }
  function save_dir2() {
    return save_dir();
  }
  var _SPACES = "	\n\v\f\r \x85\xA0";
  function _strip(s) {
    let a = 0, b = s.length;
    while (a < b && _SPACES.includes(s[a])) a += 1;
    while (b > a && _SPACES.includes(s[b - 1])) b -= 1;
    return s.slice(a, b);
  }
  function dos_name(vm, lin) {
    const raw = latin1(cstring(vm, lin));
    const last = raw.split("/").join("\\").split("\\").at(-1).split(":").at(-1);
    return _strip(last).toUpperCase();
  }
  function _existing(name) {
    for (const f of save_dir2().names()) {
      if (f.toUpperCase() === name) return f;
    }
    return null;
  }
  function _files(vm) {
    if (vm.dos_files === void 0) vm.dos_files = /* @__PURE__ */ new Map();
    return vm.dos_files;
  }
  var DosFile2 = class {
    constructor(dir, name) {
      this.dir = dir;
      this.name = name;
      this.stored = dir.read(name);
      this.data = this.stored.slice();
      this.pos = 0;
    }
    read(count) {
      const end = Math.min(this.data.length, this.pos + count);
      const out = this.pos < end ? this.data.slice(this.pos, end) : new Uint8Array(0);
      this.pos += out.length;
      return out;
    }
    _resize(size) {
      if (size === this.data.length) return;
      const grown = new Uint8Array(size);
      grown.set(size < this.data.length ? this.data.subarray(0, size) : this.data);
      this.data = grown;
    }
    write(bytes) {
      const end = this.pos + bytes.length;
      if (end > this.data.length) this._resize(end);
      this.data.set(bytes, this.pos);
      this.pos = end;
      return bytes.length;
    }
    /** Cut (or extend with zeros) the file at the current position. */
    truncate() {
      this._resize(this.pos);
      return this.pos;
    }
    seek(offset, whence = 0) {
      if (whence === 0) this.pos = offset;
      else if (whence === 1) this.pos += offset;
      else this.pos = this.data.length + offset;
      return this.pos;
    }
    tell() {
      return this.pos;
    }
    flush() {
      if (this.dir.read(this.name) !== this.stored) return;
      this.dir.write(this.name, this.data);
      this.stored = this.dir.read(this.name);
    }
    close() {
    }
  };
  function _new_handle(vm, f) {
    const open = _files(vm);
    let h = 5;
    while (open.has(h)) h += 1;
    if (h >= 20) {
      f.close();
      return [false, 4];
    }
    open.set(h, f);
    return [true, h];
  }
  function _glob_tokens(pat) {
    const out = [];
    let i = 0;
    const n = pat.length;
    while (i < n) {
      const c = pat[i];
      i += 1;
      if (c === "*") {
        if (!out.length || out.at(-1) !== "*") out.push("*");
      } else if (c === "?") {
        out.push({ any: true });
      } else if (c === "[") {
        let j = i;
        if (j < n && pat[j] === "!") j += 1;
        if (j < n && pat[j] === "]") j += 1;
        while (j < n && pat[j] !== "]") j += 1;
        if (j >= n) {
          out.push({ ch: "[" });
        } else {
          out.push(_glob_set(pat, i, j));
          i = j + 1;
        }
      } else {
        out.push({ ch: c });
      }
    }
    return out;
  }
  function _glob_set(pat, i, j) {
    const items = [];
    let negate = false;
    let k0 = i;
    if (pat[i] === "!") {
      negate = true;
      k0 = i + 1;
    }
    const stuff = pat.slice(i, j);
    if (!stuff.includes("--")) {
      for (let k = k0; k < j; k++) items.push([pat[k], false]);
    } else {
      const chunks = [];
      let a = i;
      let k = pat[i] === "!" ? i + 2 : i + 1;
      for (; ; ) {
        k = pat.indexOf("-", k);
        if (k < 0 || k >= j) break;
        chunks.push([a, k]);
        a = k + 1;
        k = k + 3;
      }
      chunks.push([a, j]);
      chunks.forEach(([s, e], ci) => {
        if (ci) items.push(["-", false]);
        for (let m2 = s; m2 < e; m2++) {
          if (s === i && m2 === i && negate) continue;
          items.push([pat[m2], pat[m2] === "-"]);
        }
      });
    }
    const ranges = [];
    let m = 0;
    while (m < items.length) {
      const [c] = items[m];
      if (m + 2 < items.length && items[m + 1][0] === "-" && !items[m + 1][1]) {
        const hi = items[m + 2][0];
        if (hi.charCodeAt(0) < c.charCodeAt(0)) {
          const e = new EngineError(`bad character range ${c}-${hi} in a file-name pattern`);
          e.name = "PatternError";
          throw e;
        }
        ranges.push([c.charCodeAt(0), hi.charCodeAt(0)]);
        m += 3;
      } else {
        ranges.push([c.charCodeAt(0), c.charCodeAt(0)]);
        m += 1;
      }
    }
    return { negate, ranges };
  }
  function _glob_one(tok, c) {
    if (tok.any) return true;
    if (tok.ch !== void 0) return tok.ch === c;
    const code = c.charCodeAt(0);
    const inside = tok.ranges.some(([lo, hi]) => lo <= code && code <= hi);
    return inside !== tok.negate;
  }
  function match_file_pattern(name, pat) {
    const toks = _glob_tokens(pat);
    let t = 0, s = 0, star = -1, mark = 0;
    while (s < name.length) {
      if (t < toks.length && toks[t] !== "*" && _glob_one(toks[t], name[s])) {
        t += 1;
        s += 1;
      } else if (t < toks.length && toks[t] === "*") {
        star = t;
        mark = s;
        t += 1;
      } else if (star >= 0) {
        t = star + 1;
        mark += 1;
        s = mark;
      } else {
        return false;
      }
    }
    while (t < toks.length && toks[t] === "*") t += 1;
    return t === toks.length;
  }
  function dos_find_first(vm, lin) {
    const name = dos_name(vm, lin);
    if (!name) return false;
    return save_dir2().names().some((f) => match_file_pattern(f.toUpperCase(), name));
  }
  function dos_open(vm, lin) {
    const path = _existing(dos_name(vm, lin));
    if (path === null) return [false, 2];
    return _new_handle(vm, new DosFile2(save_dir2(), path));
  }
  function dos_create(vm, lin) {
    const name = dos_name(vm, lin);
    if (!name || [...'*?"<>|'].some((c) => name.includes(c))) return [false, 3];
    const path = _existing(name) ?? name;
    const dir = save_dir2();
    dir.write(path, new Uint8Array(0));
    return _new_handle(vm, new DosFile2(dir, path));
  }
  function dos_delete(vm, lin) {
    const path = _existing(dos_name(vm, lin));
    if (path === null) return [false, 2];
    save_dir2().remove(path);
    return [true, 0];
  }
  function dos_close(vm, handle) {
    const open = _files(vm);
    const f = open.get(handle);
    if (f === void 0) return [false, 6];
    open.delete(handle);
    f.close();
    return [true, 0];
  }
  function dos_read(vm, handle, lin, count) {
    const f = _files(vm).get(handle);
    if (f === void 0) return [false, 6];
    const data = f.read(count);
    vm.mem.m.set(data, lin);
    return [true, data.length];
  }
  function dos_write(vm, handle, lin, count) {
    const f = _files(vm).get(handle);
    if (f === void 0) return [false, 6];
    if (count === 0) f.truncate();
    else f.write(vm.mem.m.slice(lin, lin + count));
    f.flush();
    return [true, count];
  }
  function dos_seek(vm, handle, whence, offset) {
    const f = _files(vm).get(handle);
    if (f === void 0) return [false, 6];
    f.seek(offset, whence);
    return [true, f.tell()];
  }
  function _check(vm, result, code) {
    const [ok, value] = result;
    if (!ok) fatal_error(vm, code);
    return value;
  }
  function create_file(vm, lin) {
    vm.cx = 0;
    const [ok, value] = dos_create(vm, lin);
    vm.sg16(1077, value);
    if (!ok) fatal_error(vm, 8);
  }
  function close_file(vm) {
    _check(vm, dos_close(vm, vm.g16(1077)), 14);
  }
  function _find(vm, lin) {
    wait_sample_end(vm);
    vm.cx = 0;
    const found = dos_find_first(vm, lin);
    return [found, found ? 0 : 2];
  }
  function open_file_routine(vm, lin, mode, bx) {
    wait_sample_end(vm);
    let found;
    if (mode & 512) {
      [found, mode] = _find(vm, lin);
      if (!found) return create_file(vm, lin);
    }
    if (mode & 1024) {
      [found, mode] = _find(vm, lin);
      if (found) return create_file(vm, lin);
    }
    const [ok, value] = dos_open(vm, lin);
    vm.sg16(1077, value);
    if (!ok) fatal_error(vm, 1);
    if (mode & 2048) {
      const [seek_ok, pos] = dos_seek(vm, bx, 2, vm.cx * 65536 + vm.dx);
      if (!seek_ok) fatal_error(vm, 1);
      vm.dx = Math.floor(pos / 65536) & 65535;
    }
  }
  function open_file2(vm) {
    vm.dx = vm.si;
    if (vm.mem.r8(vm.lin()) !== 255) {
      const lin = vm.lin();
      vm.si = u166(vm.si + cstring(vm, lin).length + 1);
      const mode2 = vm.fetch16();
      return open_file_routine(vm, lin, mode2, 112 * 2);
    }
    vm.si = u166(vm.si + 1);
    vm.bx = 112 * 2;
    swap_buffers(vm, 1235, 1237);
    if (vm.eval_item() === SKIP) return void 0;
    if (vm.evaluate() === SKIP) return void 0;
    const mode = vm.dx;
    vm.dx = vm.g16(1235);
    return open_file_routine(vm, CS + vm.dx, mode, vm.bx);
  }
  statement(112)(open_file2);
  statement(113)(close_file);
  function _inline_name(vm) {
    const lin = vm.lin();
    vm.dx = vm.si;
    vm.si = u166(vm.si + cstring(vm, lin).length + 1);
    return lin;
  }
  function create_empty(vm) {
    const lin = _inline_name(vm);
    vm.fetch16();
    create_file(vm, lin);
    close_file(vm);
  }
  statement(114)(create_empty);
  function delete_file(vm) {
    _check(vm, dos_delete(vm, _inline_name(vm)), 9);
  }
  statement(115)(delete_file);
  function swap16(v) {
    return (v >> 8 | v << 8) & 65535;
  }
  function read_word(vm) {
    _check(vm, dos_read(vm, vm.g16(1077), CS + 3948, 2), 13);
    vm.cx = 2;
    vm.dx = swap16(vm.g16(3948));
    return destination(vm, DEST_STORE);
  }
  statement(116)(read_word);
  function write_word(vm) {
    if (vm.evaluate() === SKIP) return void 0;
    vm.sg16(3948, swap16(vm.dx));
    vm.dx = 3948;
    vm.cx = 2;
    _check(vm, dos_write(vm, vm.g16(1077), CS + 3948, 2), 7);
  }
  statement(117)(write_word);
  function write_string(vm) {
    const lin = vm.lin();
    const n = cstring(vm, lin).length + 1;
    vm.dx = vm.si;
    vm.cx = n;
    vm.si = u166(vm.si + n);
    _check(vm, dos_write(vm, vm.g16(1077), lin, n), 7);
  }
  statement(118)(write_string);
  function _swap_words(vm, dx, words2) {
    for (let k = 0; k < words2; k++) {
      const a = vm.es * 16 + u166(dx + 2 * k);
      const lo = vm.mem.r8(a), hi = vm.mem.r8(a + 1);
      vm.mem.w8(a, hi);
      vm.mem.w8(a + 1, lo);
    }
  }
  function _is_word_array(vm, dx) {
    return vm.mem.r8(vm.es * 16 + u166(dx - 2)) === 2;
  }
  function read_block(vm) {
    const dx = u166(vm.bp + vm.fetch16());
    const count = vm.fetch16();
    vm.dx = dx;
    vm.cx = count;
    const n = _check(vm, dos_read(vm, vm.g16(1077), vm.es * 16 + dx, count), 13);
    if (_is_word_array(vm, dx)) {
      _swap_words(vm, dx, n >> 1);
      vm.cx = 0;
    }
  }
  statement(119)(read_block);
  function write_block(vm) {
    const dx = u166(vm.bp + vm.fetch16());
    const count = vm.fetch16();
    vm.dx = dx;
    vm.cx = count;
    const swapped = _is_word_array(vm, dx);
    if (swapped) _swap_words(vm, dx, count >> 1);
    _check(vm, dos_write(vm, vm.g16(1077), vm.es * 16 + dx, count), 7);
    if (_is_word_array(vm, dx)) _swap_words(vm, dx, count >> 1);
  }
  statement(120)(write_block);
  var Mouse = class {
    constructor() {
      this.x = this.y = this.buttons = 0;
      this.visible = false;
    }
  };
  function _mouse(vm) {
    if (vm.mouse == null) vm.mouse = new Mouse();
    return vm.mouse;
  }
  function mouse_registers(vm) {
    const m = _mouse(vm);
    return [m.x, m.y, m.buttons];
  }
  function mouse_set_position(vm, x, y) {
    const m = _mouse(vm);
    m.x = x;
    m.y = y;
  }
  function _pointer_item(vm) {
    return vm.g16(1121) * 16 + u166(vm.g16(1119) + vm.g16(1129));
  }
  function show_pointer(vm) {
    if (vm.g8(1308)) return void 0;
    vm.sg8(1132, 1);
    vm.sg8(1133, 255);
    if (vm.g8(1058) === 0) {
      _mouse(vm).visible = true;
      return void 0;
    }
    const item = _pointer_item(vm);
    vm.mem.w8(item + 34, 0);
    vm.mem.w16(item + 12, vm.g16(1311));
    vm.mem.w16(item + 14, vm.g16(1313));
  }
  statement(132)(show_pointer);
  function hide_pointer(vm) {
    if (vm.g8(1308)) return void 0;
    vm.sg8(1132, 255);
    if (vm.g8(1058) === 0) _mouse(vm).visible = false;
  }
  statement(133)(hide_pointer);
  function read_mouse(vm) {
    let x, y, buttons;
    if (vm.g8(1308)) {
      x = y = buttons = 65535;
    } else {
      [x, y, buttons] = mouse_registers(vm);
      if (vm.g8(1058) !== 1) x >>= 1;
      if (vm.g8(1058) === 0) {
        x = u166(x + 1);
        y = u166(y + 1);
      }
    }
    vm.cx = buttons;
    for (const value of [x, y, buttons]) {
      vm.dx = value;
      if (destination(vm, DEST_STORE) === SKIP) return void 0;
    }
  }
  statement(134)(read_mouse);
  function set_mouse(vm) {
    if (vm.evaluate() === SKIP) return void 0;
    if (vm.evaluate_keep() === SKIP) return void 0;
    let x = u166(vm.dx - 1);
    if (vm.g8(1058) !== 1) x = u166(x * 2);
    if (vm.g8(1308) === 0) mouse_set_position(vm, x, u166(vm.cx - 1));
  }
  statement(136)(set_mouse);
  var InputNeeded = class extends EngineError {
  };
  function _line_available(vm) {
    if (typeof vm.key_source === "function") return true;
    const keys = (vm.g8(1673) ? [vm.g8(1673)] : []).concat(Array.from(vm.keys ?? []));
    return keys.some((k) => (k & 255) === 13);
  }
  function read_key(vm) {
    for (; ; ) {
      let k = vm.g8(1673);
      if (k === 0) {
        const keys = vm.keys ?? null;
        if (keys !== null && keys.length) {
          k = keys.shift() & 255;
        } else if (typeof vm.key_source === "function") {
          k = vm.key_source() & 255;
        } else {
          throw new InputNeeded();
        }
      }
      vm.sg8(1673, 0);
      vm.dx = 0;
      if (0 < k && k < 128) return k;
    }
  }
  function read_line(vm, accept) {
    const start = vm.g16(1235);
    let bx = start;
    for (; ; ) {
      const k = read_key(vm);
      if (k === 13) {
        vm.sg8(bx, 0);
        return;
      }
      if (k === 8) {
        if (bx !== start) {
          bx = u166(bx - 1);
          vm.sg8(bx, 0);
          _echo(vm, [8, 32, 8]);
        }
        continue;
      }
      if (accept(k)) {
        vm.sg8(bx, k);
        bx = u166(bx + 1);
        _echo(vm, [k]);
      }
    }
  }
  function parse_number(vm) {
    vm.sg16(913, 10);
    let si = vm.g16(1235);
    let neg = 0, value = 0;
    if (vm.g8(si)) {
      if (vm.g8(si) === 45) {
        neg = 1;
        si = u166(si + 1);
      }
      while (48 <= vm.g8(si) && vm.g8(si) <= 57) {
        value = u166(value * 10 + vm.g8(si) - 48);
        si = u166(si + 1);
      }
    }
    vm.cx = neg;
    vm.dx = neg ? u166(-value) : value;
  }
  function _input(number) {
    return function h(vm) {
      if (!_line_available(vm)) {
        vm.si = u166(vm.si - 1);
        throw new InputNeeded();
      }
      vm.sg8(1057, 0);
      if (number) {
        read_line(vm, (k) => k === 45 || 48 <= k && k <= 57);
        parse_number(vm);
      } else {
        read_line(vm, (k) => true);
      }
      destination(vm, DEST_STORE);
      return void 0;
    };
  }
  statement(176)(_input(true));
  statement(177)(_input(false));
  statement(200, 201, 211, 212)((vm) => void 0);
  function two_discarded(vm) {
    _evaluations(vm, 2);
  }
  statement(130)(two_discarded);
  function evaluate_for_effect(vm) {
    _evaluations(vm, 1);
  }
  statement(213, 217)(evaluate_for_effect);
  function _two_values(vm) {
    if (vm.evaluate() === SKIP) return void 0;
    vm.evaluate_keep();
    return void 0;
  }
  statement(122, 123, 189, 216)(_two_values);
  function own_graphics(vm) {
    vm.sg8(1170, 0);
    vm.evaluate();
  }
  statement(129)(own_graphics);
  function driver_call(vm) {
    const cx = vm.cx;
    if (!_evaluations(vm, 3)) return void 0;
    vm.cx = cx;
  }
  statement(174)(driver_call);
  function driver_read(vm) {
    const cx = vm.cx;
    for (const value of [175 * 2, cx]) {
      vm.dx = value;
      if (destination(vm, DEST_STORE) === SKIP) return void 0;
    }
    vm.dx = 175 * 2;
    return destination(vm, DEST_STORE);
  }
  statement(175)(driver_read);
  function unused_414(vm) {
    if (vm.evaluate() === SKIP) return void 0;
    vm.sg8(1044, vm.dx);
  }
  statement(187)(unused_414);
  function unused_field(vm) {
    if (vm.evaluate() === SKIP) return void 0;
    vm.so8(-47, vm.dx);
    _evaluations(vm, 3);
  }
  statement(214)(unused_field);
  function evaluate_swapped(vm) {
    swap_buffers(vm, 1235, 1237);
    vm.bx = 218 * 2;
    vm.eval_item();
  }
  statement(218)(evaluate_swapped);
  register_module("ops_io", ops_io_exports);

  // ../../work/legacy/engine/render.js
  var render_exports = {};
  __export(render_exports, {
    BIT_REVERSE: () => BIT_REVERSE,
    BYTES_PER_ROW: () => BYTES_PER_ROW,
    CGAVideo: () => CGAVideo,
    CGA_FILL_BYTES: () => CGA_FILL_BYTES,
    CGA_REVERSE: () => CGA_REVERSE,
    EDGE_MASKS: () => EDGE_MASKS,
    EGAVideo: () => EGAVideo,
    EGA_PALETTE_TABLE: () => EGA_PALETTE_TABLE,
    PAGE_DISPLAY: () => PAGE_DISPLAY,
    PAGE_LAYER: () => PAGE_LAYER,
    PAGE_WORK: () => PAGE_WORK,
    _CGABlit: () => _CGABlit,
    _Scratch: () => _Scratch,
    _cga_edges: () => _cga_edges,
    _cga_fill: () => _cga_fill,
    _cga_masked0: () => _cga_masked0,
    _cga_masked_shift: () => _cga_masked_shift,
    _cga_merge: () => _cga_merge,
    _cga_opaque0: () => _cga_opaque0,
    _cga_opaque_shift: () => _cga_opaque_shift,
    _cga_rows: () => _cga_rows,
    _cga_setup_masked: () => _cga_setup_masked,
    _cga_setup_opaque: () => _cga_setup_opaque,
    _copy_rect: () => _copy_rect,
    _edges_into: () => _edges_into,
    _ega_bitmap: () => _ega_bitmap,
    _ega_draw_at: () => _ega_draw_at,
    _ega_fill: () => _ega_fill,
    _ega_opaque_bytes: () => _ega_opaque_bytes,
    _node_rect: () => _node_rect,
    _setup: () => _setup,
    _setup_mirrored: () => _setup_mirrored,
    cga_clear: () => cga_clear,
    cga_copy_layer: () => cga_copy_layer,
    cga_copy_to_screen: () => cga_copy_to_screen2,
    cga_draw: () => cga_draw,
    cga_next_row: () => cga_next_row,
    cga_page: () => cga_page,
    cga_rgb: () => cga_rgb,
    cga_row_offset: () => cga_row_offset,
    cs_es: () => cs_es,
    edges: () => edges,
    ega_address: () => ega_address,
    ega_attributes: () => ega_attributes,
    ega_bitmap: () => ega_bitmap,
    ega_clear: () => ega_clear,
    ega_copy_layer: () => ega_copy_layer,
    ega_copy_to_screen: () => ega_copy_to_screen,
    ega_draw: () => ega_draw,
    ega_rgb: () => ega_rgb,
    follow: () => follow,
    palette: () => palette2,
    pointer_hide: () => pointer_hide,
    pointer_overlaps: () => pointer_overlaps,
    pointer_show: () => pointer_show,
    render: () => render,
    s16: () => s163,
    set_cga_page: () => set_cga_page,
    to_rgb: () => to_rgb,
    u16: () => u167,
    vga_rgb: () => vga_rgb,
    video_for: () => video_for,
    view_nodes: () => view_nodes,
    views: () => views
  });
  var PAGE_DISPLAY = 0;
  var PAGE_WORK = 8192;
  var PAGE_LAYER = 16384;
  var BYTES_PER_ROW = 40;
  var EDGE_MASKS = 37044;
  var BIT_REVERSE = 37300;
  var EGA_PALETTE_TABLE = 38036;
  function u167(v) {
    return v & 65535;
  }
  function s163(v) {
    v &= 65535;
    return v & 32768 ? v - 65536 : v;
  }
  function _slice(start, stop, length) {
    if (start < 0) {
      start += length;
      if (start < 0) start = 0;
    } else if (start > length) start = length;
    if (stop < 0) {
      stop += length;
      if (stop < 0) stop = 0;
    } else if (stop > length) stop = length;
    return [start, stop < start ? start : stop];
  }
  function follow(mem, seg, off) {
    const a = seg * 16 + off;
    const lo = mem.r16(a);
    let hi = mem.r16(a + 2);
    let total = off + lo;
    if (total > 65535) hi += 1;
    hi &= 65535;
    total &= 65535;
    seg = u167(seg + u167(((hi & 255) << 8 | hi >> 8) << 4) + (total >> 4));
    return [seg, total & 15];
  }
  function _bitmap_layout(mem, rec) {
    const kind = mem.r8(rec) & 3;
    const w1 = mem.r16(rec + 2), h1 = mem.r16(rec + 4);
    const h = h1 + 1;
    const groups = Math.floor((u167((w1 | 7) + 1) >> 1) / 4);
    const block = (u167(w1 + 1) >> 3 & 255) * (u167(h1 + 1) & 255);
    return { kind, h, w: Math.min(w1 + 1, 8 * groups), groups, data: rec + 6, block };
  }
  function _bitmap_row(m, L, sy, c0, c1, out) {
    const end = m.length;
    const g0 = c0 >> 3, g1 = c1 + 7 >> 3;
    for (let g = g0; g < g1; g++) {
      let a3, a2, a1, a0;
      if (L.kind === 0) {
        const a = L.data + (sy * L.groups + g) * 4;
        a3 = a;
        a2 = a + 1;
        a1 = a + 2;
        a0 = a + 3;
      } else {
        a3 = L.data + sy * L.groups + g;
        a2 = a3 + L.block;
        a1 = a2 + L.block;
        a0 = a1 + L.block;
      }
      const b3 = a3 < end ? m[a3] : 0, b2 = a2 < end ? m[a2] : 0;
      const b1 = a1 < end ? m[a1] : 0, b0 = a0 < end ? m[a0] : 0;
      const first = Math.max(8 * g, c0), last = Math.min(8 * g + 8, c1);
      for (let c = first; c < last; c++) {
        const s = 7 - (c & 7);
        out[c] = (b3 >> s & 1) << 3 | (b2 >> s & 1) << 2 | (b1 >> s & 1) << 1 | b0 >> s & 1;
      }
    }
  }
  var _ROW = new Uint8Array(1024);
  function _row_buffer(n) {
    if (_ROW.length < n) _ROW = new Uint8Array(Math.max(n, 2 * _ROW.length));
    return _ROW;
  }
  function ega_bitmap(mem, rec) {
    const L = _bitmap_layout(mem, rec);
    const pix = new Uint8Array(L.h * L.w);
    const row = _row_buffer(L.w);
    for (let sy = 0; sy < L.h; sy++) {
      _bitmap_row(mem.m, L, sy, 0, L.w, row);
      pix.set(row.subarray(0, L.w), sy * L.w);
    }
    return { pix, h: L.h, w: L.w };
  }
  var EGAVideo = class _EGAVideo {
    constructor() {
      this.pix = new Uint8Array(65536 * 8);
    }
    /** From four 64 KB plane images, plane 0 first. */
    static from_planes(planes) {
      const v = new _EGAVideo();
      for (let p = 0; p < 4; p++) {
        const plane = planes[p];
        if (plane.length !== 65536) {
          throw new ValueError(`pixel ranges of different lengths: ${65536 * 8} and ${plane.length * 8}`);
        }
        for (let b = 0; b < 65536; b++) {
          const byte = plane[b];
          if (!byte) continue;
          for (let k = 0; k < 8; k++) v.pix[8 * b + k] |= (byte >> 7 - k & 1) << p;
        }
      }
      return v;
    }
    planes() {
      const out = [];
      for (let p = 0; p < 4; p++) {
        const plane = new Uint8Array(65536);
        for (let b = 0; b < 65536; b++) {
          let byte = 0;
          for (let k = 0; k < 8; k++) byte |= (this.pix[8 * b + k] >> p & 1) << 7 - k;
          plane[b] = byte;
        }
        out.push(plane);
      }
      return out;
    }
    /** (rows, 320) view of the page starting at byte `offset`: a Uint8Array of rows * 320 pixels,
     * row by row, sharing this.pix. */
    page(offset, rows = 200) {
      const [lo, hi] = _slice(offset * 8, offset * 8 + rows * 320, this.pix.length);
      if (hi - lo !== rows * 320) throw new ValueError(`cannot view ${hi - lo} pixels as ${rows} rows of 320`);
      return this.pix.subarray(lo, hi);
    }
    byte_pixels(addr) {
      const a = (addr & 65535) * 8;
      return this.pix.subarray(a, a + 8);
    }
    /** Write 8 colours (leftmost first) to the byte at `addr` where `mask` has a bit. */
    write_masked(addr, colours, mask) {
      if (!mask) return;
      const a = (addr & 65535) * 8;
      for (let k = 0; k < 8; k++) {
        if (mask & 128 >> k) this.pix[a + k] = colours[k];
      }
    }
    /** Store one byte into one plane (map mask with a single plane, plain write). */
    write_planes(addr, plane, value) {
      const a = (addr & 65535) * 8;
      const keep = ~(1 << plane) & 255;
      for (let k = 0; k < 8; k++) {
        this.pix[a + k] = this.pix[a + k] & keep | (value >> 7 - k & 1) << plane;
      }
    }
  };
  function video_for(vm) {
    return vm.g8(1058) ? new EGAVideo() : new CGAVideo();
  }
  var CGAVideo = class {
  };
  function edges(vm, left2, width_minus_1) {
    let bp = 0;
    const dx = left2 & 7;
    const ax = 8 - dx;
    let bx = width_minus_1;
    if (!(ax >= s163(bx))) {
      bx = u167(bx - ax);
      bp = bx >> 3;
      bx = (bx & 7) + ax & 15;
    }
    const idx = u167((u167(bx << 3) | dx) << 1);
    const word = vm.g16(u167(EDGE_MASKS + idx));
    return [bp, word & 255, word >> 8];
  }
  function ega_address(x, y) {
    return u167(u167(y * 320) + x) >> 3;
  }
  function ega_clear(vm, video) {
    vm.sg16(1027, PAGE_WORK);
    const x0 = vm.g16(1175), y0 = vm.g16(1177);
    const span = u167(vm.g16(1179) - x0);
    if (span === 0 || video == null) return;
    const nbytes = (span >> 3) + 1;
    const rows = u167(vm.g16(1181) - y0 + 1) || 65536;
    const di = u167(ega_address(x0, y0) + PAGE_WORK);
    const pix = video.pix, end = pix.length;
    for (let r = 0; r < rows; r++) {
      const a = u167(di + r * BYTES_PER_ROW) * 8;
      pix.fill(0, a, Math.min(a + nbytes * 8, end));
    }
  }
  function _copy_rect(vm, video, x0, y0, x1, y1, src, dst, xor) {
    if (video == null) return;
    const nbytes = (u167(x1 - x0) >> 3) + 1;
    const d = s163(y1 - y0);
    const rows = d >= 0 ? d + 1 : 1;
    const base = ega_address(x0, y0);
    const pix = video.pix, end = pix.length;
    const n = nbytes * 8;
    for (let r = 0; r < rows; r++) {
      const s = u167(base + src + r * BYTES_PER_ROW) * 8;
      const t = u167(base + dst + r * BYTES_PER_ROW) * 8;
      const ls = Math.min(s + n, end) - s;
      const lt = Math.min(t + n, end) - t;
      if (ls === lt) {
        pix.copyWithin(t, s, s + ls);
        if (xor) {
          for (let i = t; i < t + lt; i++) pix[i] ^= xor;
        }
      } else if (ls === 1) {
        pix.fill(pix[s] ^ xor, t, t + lt);
      } else {
        throw new ValueError(`cannot copy ${ls} pixels into a range of ${lt}`);
      }
    }
  }
  function ega_copy_to_screen(vm, video) {
    vm.sg16(1025, PAGE_WORK);
    vm.sg16(1027, PAGE_DISPLAY);
    const xor = vm.g8(1059) === 1 ? 0 : 13;
    _copy_rect(
      vm,
      video,
      vm.g16(1175),
      vm.g16(1177),
      vm.g16(1179),
      vm.g16(1181),
      PAGE_WORK,
      PAGE_DISPLAY,
      xor
    );
  }
  function ega_copy_layer(vm, video) {
    if (vm.g16(1623) === 0) return;
    vm.sg16(1025, PAGE_LAYER);
    vm.sg16(1027, PAGE_WORK);
    _copy_rect(
      vm,
      video,
      vm.g16(1213),
      vm.g16(1215),
      vm.g16(1217),
      vm.g16(1219),
      PAGE_LAYER,
      PAGE_WORK,
      0
    );
  }
  function ega_draw(vm, video, node) {
    vm.sg16(1027, vm.g16(1639));
    _ega_draw_at(vm, video, node);
  }
  function _ega_draw_at(vm, video, node) {
    const mem = vm.mem;
    const n = vm.g16(1121) * 16 + node;
    const [rseg, roff] = follow(mem, mem.r16(n + 10), mem.r16(n + 8));
    const rec = rseg * 16 + roff;
    const x = mem.r16(n + 12);
    vm.sg16(36976, x);
    if (s163(x) > s163(vm.g16(1217))) return;
    const y = mem.r16(n + 14);
    vm.sg16(36978, y);
    if (s163(y) > s163(vm.g16(1219))) return;
    let right2 = u167(x + mem.r16(rec + 2));
    if (s163(right2) < s163(vm.g16(1213))) return;
    let bottom = u167(y + mem.r16(rec + 4));
    if (s163(bottom) < s163(vm.g16(1215))) return;
    const left2 = s163(x) >= s163(vm.g16(1213)) ? x : vm.g16(1213);
    const top = s163(y) >= s163(vm.g16(1215)) ? y : vm.g16(1215);
    right2 = s163(right2) <= s163(vm.g16(1217)) ? right2 : vm.g16(1217);
    bottom = s163(bottom) <= s163(vm.g16(1219)) ? bottom : vm.g16(1219);
    vm.sg16(1193, left2);
    vm.sg16(1195, top);
    vm.sg16(1197, right2);
    vm.sg16(1199, bottom);
    vm.sg16(36980, u167(right2 - left2));
    const rows = bottom - top + 1 & 255;
    vm.sg8(36986, rows);
    const mirror = mem.r8(n + 34) & 1;
    const kind = mem.r8(rec) & 3;
    vm.sg16(37e3, 0);
    const clip = [s163(left2), s163(top), s163(right2), rows || 256];
    if (kind === 1) {
      _ega_fill(vm, video, rec, left2, top, rows || 256);
    } else if (kind === 0 || kind === 2) {
      if (mirror) _setup_mirrored(vm, rseg, roff, left2, top);
      else _setup(vm, rseg, roff, left2, top);
      const di = u167(u167(top * BYTES_PER_ROW) + (left2 >> 3) + vm.g16(1027));
      if (kind === 2) {
        if (vm.g8(36997)) vm.sg8(36984, vm.g8(36984) + 1);
        vm.sg16(37015, vm.g16(36994));
        vm.sg16(37017, di);
      } else {
        vm.sg8(36986, 0);
      }
      if (video != null) {
        if (kind === 2 && (x & 7) === 0) _ega_opaque_bytes(vm, video, rseg, di, mirror);
        else _ega_bitmap(vm, video, rec, s163(x), s163(y), mirror, kind === 0, clip);
      }
    } else {
      throw new NotImplementedError("record type 3 reached the blitter (0x9886)");
    }
  }
  function _ega_fill(vm, video, rec, left2, top, rows) {
    const [bp, lmask, rmask] = edges(vm, left2, vm.g16(36980));
    vm.sg8(36997, lmask);
    vm.sg8(36999, rmask);
    if (video == null) return;
    const colour = vm.mem.r8(rec + 1) & 15;
    const di = u167(ega_address(left2, top) + vm.g16(1027));
    const pix = video.pix;
    const put = (addr, mask) => {
      const a = (addr & 65535) * 8;
      for (let k = 0; k < 8; k++) {
        if (mask & 128 >> k) pix[a + k] = colour;
      }
    };
    for (let r = 0; r < rows; r++) {
      const a = u167(di + r * BYTES_PER_ROW);
      let k = 0;
      if (lmask) put(u167(a + k++), lmask);
      for (let i = 0; i < bp; i++) put(u167(a + k++), 255);
      if (rmask) put(u167(a + k++), rmask);
    }
  }
  function _setup(vm, rseg, roff, left2, top) {
    const mem = vm.mem;
    const rec = rseg * 16 + roff;
    let si = roff;
    vm.sg16(36994, roff);
    const w1 = mem.r16(rec + 2), h1 = mem.r16(rec + 4);
    vm.sg16(36992, (u167(w1 + 1) >> 3 & 255) * (u167(h1 + 1) & 255));
    const cx = u167((w1 | 7) + 1) >> 1;
    vm.sg16(36982, cx);
    let ax = s163(left2) >> 1 & 65532;
    const dx = s163(vm.g16(36976)) >> 1 & 65532;
    ax = u167(ax - dx);
    if (!(ax & 32768)) {
      si = u167(si + ax);
      vm.sg16(36994, vm.g16(36994) + (ax >> 2));
    }
    ax = u167(u167(top - vm.g16(36978)) * cx);
    vm.sg16(36994, vm.g16(36994) + (ax >> 2) + 6);
    si = u167(si + ax + 6);
    _edges_into(vm, left2, cx, -1);
    return si;
  }
  function _setup_mirrored(vm, rseg, roff, left2, top) {
    const mem = vm.mem;
    const rec = rseg * 16 + roff;
    let si = roff;
    vm.sg16(36994, roff);
    const w1 = mem.r16(rec + 2), h1 = mem.r16(rec + 4);
    vm.sg16(36992, (u167(w1 + 1) >> 3 & 255) * (u167(h1 + 1) & 255));
    const cx = u167((w1 | 7) + 1) >> 1;
    vm.sg16(36982, cx);
    let ax = s163(left2) >> 1 & 65532;
    const dx = s163(vm.g16(36976)) >> 1 & 65532;
    ax = u167(ax - dx);
    if (!(ax & 32768)) {
      si = u167(si - ax);
      vm.sg16(36994, vm.g16(36994) - (ax >> 2));
    }
    ax = u167(u167(top - vm.g16(36978) + 1) * cx);
    vm.sg16(36994, vm.g16(36994) + (ax >> 2) + 5);
    si = u167(si + ax + 4);
    _edges_into(vm, left2, cx, 1);
    return si;
  }
  function _edges_into(vm, left2, row_bytes, sign) {
    const [bp, lmask, rmask] = edges(vm, left2, vm.g16(36980));
    vm.sg8(36997, lmask);
    vm.sg8(36999, rmask);
    vm.sg16(36984, bp);
    const bx = bp + (lmask ? 1 : 0) + (rmask ? 1 : 0);
    vm.sg16(36988, BYTES_PER_ROW - bx);
    vm.sg16(36990, u167(row_bytes + sign * 4 * bx));
  }
  function _ega_opaque_bytes(vm, video, rseg, di0, mirror) {
    const mem = vm.mem;
    const m = mem.m;
    const count = vm.g8(36984) + 1 & 255;
    const rows = vm.g8(36986) || 256;
    const skip_src = s163(vm.g16(36990)) >> 2;
    const skip_dst = vm.g16(36988);
    const block = vm.g16(36992);
    const base = rseg * 16;
    const rev = CS + BIT_REVERSE;
    const pix = video.pix;
    const planes = [3, 2, 1, 0];
    for (let k = 0; k < 4; k++) {
      const plane = planes[k];
      const keep = ~(1 << plane) & 255;
      let si = u167(vm.g16(37015) + k * block);
      let di = di0;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < count; c++) {
          let b = mem.r8(base + si);
          if (mirror) {
            b = m[rev + b];
            si = u167(si - 1);
          } else {
            si = u167(si + 1);
          }
          const a = di * 8;
          for (let p = 0; p < 8; p++) pix[a + p] = pix[a + p] & keep | (b >> 7 - p & 1) << plane;
          di = u167(di + 1);
        }
        si = u167(si + skip_src);
        di = u167(di + skip_dst);
      }
    }
  }
  function _ega_bitmap(vm, video, rec, x, y, mirror, masked, clip) {
    const [left2, top, right2, rows] = clip;
    const L = _bitmap_layout(vm.mem, rec);
    const h = L.h, w = L.w;
    const m = vm.mem.m;
    const row = _row_buffer(w);
    const page = vm.g16(1027);
    const pix = video.pix, end = pix.length;
    for (let r = 0; r < rows; r++) {
      const sy = top - y + r;
      if (!(0 <= sy && sy < h)) continue;
      const sx0 = left2 - x;
      const [lo, hi] = _slice(sx0, sx0 + (right2 - left2 + 1), w);
      const size = hi - lo;
      const start = u167(page + ega_address(0, top + r)) * 8 + left2;
      const [dlo, dhi] = _slice(start, start + size, end);
      const dsize = dhi - dlo;
      if (masked) {
        if (dsize !== size) {
          throw new IndexError(`mask length ${size} does not match ${dsize} pixels`);
        }
      } else if (dsize !== size && size !== 1) {
        throw new ValueError(`cannot copy ${size} pixels into a range of ${dsize}`);
      }
      if (size === 0) continue;
      if (mirror) _bitmap_row(m, L, sy, w - hi, w - lo, row);
      else _bitmap_row(m, L, sy, lo, hi, row);
      if (masked) {
        for (let i = 0; i < size; i++) {
          const v = mirror ? row[w - 1 - (lo + i)] : row[lo + i];
          if (v) pix[dlo + i] = v;
        }
      } else if (dsize !== size) {
        pix.fill(mirror ? row[w - 1 - lo] : row[lo], dlo, dhi);
      } else {
        for (let i = 0; i < size; i++) pix[dlo + i] = mirror ? row[w - 1 - (lo + i)] : row[lo + i];
      }
    }
  }
  function pointer_overlaps(vm) {
    const x = s163(vm.g16(1311)), y = s163(vm.g16(1313));
    if (x > s163(vm.g16(1179)) || y > s163(vm.g16(1181))) return 0;
    if (x + 15 < s163(vm.g16(1175)) || y + 15 < s163(vm.g16(1177))) return 0;
    return 1;
  }
  function pointer_hide(vm, video) {
    const offs = [1175, 1179, 1177, 1181];
    const saved = offs.map((o) => vm.g16(o));
    const x = vm.g16(1311), y = vm.g16(1313);
    vm.sg16(1175, x & 65528);
    vm.sg16(1179, Math.min(s163(x + 15), 319) | 7);
    vm.sg16(1177, y);
    vm.sg16(1181, Math.min(s163(y + 15), 199));
    ega_copy_to_screen(vm, video);
    for (let i = 0; i < 4; i++) vm.sg16(offs[i], saved[i]);
  }
  function pointer_show(vm, video) {
    const keep = [1027, 1213, 1217, 1215, 1219, 1193, 1197, 1195, 1199];
    const saved = keep.map((o) => vm.g16(o));
    vm.sg16(1027, PAGE_DISPLAY);
    const node = u167(vm.g16(1119) + vm.g16(1129));
    const n = vm.g16(1121) * 16 + node;
    const x = vm.g16(1311), y = vm.g16(1313);
    vm.mem.w8(n + 34, 0);
    vm.mem.w16(n + 12, x);
    vm.sg16(1213, x);
    vm.sg16(1217, Math.min(s163(x + 15), 319));
    vm.mem.w16(n + 14, y);
    vm.sg16(1215, y);
    vm.sg16(1219, Math.min(s163(y + 15), 199));
    _ega_draw_at(vm, video, node);
    for (let i = 0; i < keep.length; i++) vm.sg16(keep[i], saved[i]);
  }
  var CGA_FILL_BYTES = 49504;
  var CGA_REVERSE = 49248;
  function cga_row_offset(x, y) {
    const off = u167(80 * (y >> 1) + (x >> 2));
    return y & 1 ? off ^ 8192 : off;
  }
  function cga_next_row(di, add) {
    di = u167(di + add) ^ 8192;
    return di & 8192 ? u167(di - 80) : di;
  }
  function _cga_rows(vm, x, y0, y1, words2, write) {
    let di = cga_row_offset(x, y0);
    const rows = u167(y1 - y0 + 1) || 65536;
    const skip = u167(80 - 2 * words2);
    for (let r = 0; r < rows; r++) {
      write(di, 2 * words2);
      di = cga_next_row(u167(di + 2 * words2), skip);
    }
  }
  function cga_clear(vm, video) {
    const base = vm.g16(1023) * 16;
    const m = vm.mem.m;
    const write = (di, n) => {
      for (let k = 0; k < n; k++) m[base + u167(di + k)] = 0;
    };
    _cga_rows(vm, vm.g16(1175), vm.g16(1177), vm.g16(1181), vm.g16(1183), write);
  }
  function cga_copy_to_screen2(vm, video) {
    const src = vm.g16(1023) * 16;
    const m = vm.mem.m;
    const write = (di, n) => {
      for (let k = 0; k < n; k++) m[753664 + u167(di + k)] = m[src + u167(di + k)];
    };
    _cga_rows(vm, vm.g16(1175), vm.g16(1177), vm.g16(1181), vm.g16(1183), write);
  }
  function cga_copy_layer(vm, video) {
    const dst = vm.g16(1023) * 16;
    const sseg = vm.g16(1623) * 16;
    const m = vm.mem.m;
    let di = cga_row_offset(vm.g16(1213), vm.g16(1215));
    let si = u167(di + vm.g16(1621));
    const words2 = vm.g16(1183);
    const rows = u167(vm.g16(1219) - vm.g16(1215) + 1) || 65536;
    const skip = u167(80 - 2 * words2);
    for (let r = 0; r < rows; r++) {
      for (let k = 0; k < 2 * words2; k++) m[dst + u167(di + k)] = m[sseg + u167(si + k)];
      si = u167(si + 2 * words2 + skip) ^ 8192;
      di = u167(di + 2 * words2 + skip) ^ 8192;
      if (si & 8192) {
        si = u167(si - 80);
        di = u167(di - 80);
      }
    }
  }
  var _CGABlit = class {
    constructor(vm, rseg) {
      this.vm = vm;
      this.m = vm.mem.m;
      this.src = rseg * 16;
      this.dst = vm.g16(1639) * 16;
      this.si = 0;
      this.di = 0;
      this.down = false;
    }
    lodsb() {
      const v = this.m[this.src + this.si];
      this.si = u167(this.down ? this.si - 1 : this.si + 1);
      return v;
    }
    lodsw() {
      const a = this.src + this.si;
      const v = this.m[a] | this.m[this.src + u167(this.si + 1)] << 8;
      this.si = u167(this.down ? this.si - 2 : this.si + 2);
      return v;
    }
    dest() {
      return this.m[this.dst + this.di];
    }
    /** Every store of the blitters runs with the direction flag clear (cld before stosb). */
    stosb(v) {
      this.m[this.dst + this.di] = v & 255;
      this.di = u167(this.di + 1);
    }
    rev(b) {
      return this.vm.g8(CGA_REVERSE + b);
    }
    next_row(src_skip) {
      this.si = u167(this.si + this.vm.g16(src_skip));
      this.di = cga_next_row(this.di, this.vm.g16(2277));
    }
    /** Count down the rows left in cs:[0x3a3]; true when none is left (dec word cs:[0x3a3];
     * je done). */
    row_done() {
      const v = u167(this.vm.g16(931) - 1);
      this.vm.sg16(931, v);
      return v === 0;
    }
  };
  var _CGA_MASKED = [_cga_masked0, _cga_masked_shift, _cga_masked_shift, _cga_masked_shift];
  var _CGA_OPAQUE = [_cga_opaque0, _cga_opaque_shift, _cga_opaque_shift, _cga_opaque_shift];
  function cga_draw(vm, video, node) {
    const mem = vm.mem;
    const g = (o) => vm.g16(o), sg = (o, v) => vm.sg16(o, v);
    const n = vm.g16(1121) * 16 + node;
    const [rseg, roff] = follow(mem, mem.r16(n + 10), mem.r16(n + 8));
    const rec = rseg * 16 + roff;
    sg(2293, roff);
    const mirror = mem.r8(n + 34);
    vm.sg8(1203, mirror);
    const kind = mem.r8(rec);
    vm.sg8(1205, kind);
    vm.sg8(1206, vm.g8(CGA_FILL_BYTES + (mem.r8(rec + 1) & 3)));
    const w1 = mem.r16(rec + 2), h1 = mem.r16(rec + 4);
    sg(2297, u167(s163(u167(w1 + 1)) >> 1));
    const x = mem.r16(n + 12), y = mem.r16(n + 14);
    if (s163(x) > s163(g(1217)) || s163(y) > s163(g(1219))) return;
    const right2 = u167(x + w1);
    if (s163(right2) < s163(g(1213))) return;
    const bottom = u167(y + h1);
    if (s163(bottom) < s163(g(1215))) return;
    sg(1193, s163(x) >= s163(g(1213)) ? x : g(1213));
    sg(1195, s163(y) >= s163(g(1215)) ? y : g(1215));
    sg(1197, s163(right2) <= s163(g(1217)) ? right2 : g(1217));
    sg(1199, s163(bottom) <= s163(g(1219)) ? bottom : g(1219));
    sg(2273, u167(g(1181) - g(1177) + 1));
    sg(2289, cga_row_offset(g(1193), g(1195)));
    const nbytes = u167((g(1197) | 3) - (g(1193) & 65532) + 1) >> 2;
    sg(2281, nbytes);
    sg(2277, u167(80 - nbytes));
    const b = new _CGABlit(vm, rseg);
    if (kind === 2) {
      if (mirror === 0) {
        _cga_setup_opaque(vm, b, n, rec, roff, nbytes, false);
        _CGA_OPAQUE[g(2285)](vm, b, false);
      } else if (mirror === 1) {
        _cga_setup_opaque(vm, b, n, rec, roff, nbytes, true);
        _CGA_OPAQUE[g(2285)](vm, b, true);
      }
      return;
    }
    if (kind === 1 || mirror === 0) {
      _cga_setup_masked(vm, b, n, rec, roff, nbytes, false);
      if (kind === 0) _CGA_MASKED[g(2285)](vm, b, false);
      else if (kind === 1) _cga_fill(vm, b);
      return;
    }
    if (mirror === 1) {
      _cga_setup_masked(vm, b, n, rec, roff, nbytes, true);
      _CGA_MASKED[g(2285)](vm, b, true);
    }
  }
  function _cga_edges(vm, x, rec, step) {
    const g = (o) => vm.g16(o), sg = (o, v) => vm.sg16(o, v);
    vm.sg8(1201, 0);
    vm.sg8(1202, 0);
    const shift = x & 3;
    sg(2285, shift);
    if (shift) {
      if (s163(x) > s163(g(1213))) {
        vm.sg8(1201, 1);
        sg(2275, g(2275) + step);
      }
      if (s163(u167(x + vm.mem.r16(rec + 2))) < s163(g(1217))) {
        vm.sg8(1202, 1);
        sg(2281, g(2281) - 1);
        sg(2275, g(2275) + step);
      }
    }
    sg(931, u167(g(1199) - g(1195) + 1));
  }
  function _cga_setup_masked(vm, b, n, rec, roff, nbytes, mirror) {
    const g = (o) => vm.g16(o), sg = (o, v) => vm.sg16(o, v), mem = vm.mem;
    const w1 = mem.r16(rec + 2);
    const x = mem.r16(n + 12), y = mem.r16(n + 14);
    sg(2275, u167((u167((u167(w1 + 1) >> 2) - nbytes) << 1) - 2));
    _cga_edges(vm, x, rec, 2);
    let si = roff;
    let ax = u167(u167(g(1195) - y) * (u167(w1 + 1) >> 1));
    if (!mirror) {
      ax = u167(ax + (u167(g(1193) - x) >> 1));
      if (!(ax & 32768)) si = u167(si + (ax & 65534));
      si = u167(si + 6);
    } else {
      ax = u167(ax + (u167(u167(x + w1 - g(1197)) & 65532) >> 1));
      if (!(ax & 32768)) si = u167(si + ax);
      si = u167(si + 6);
      if (vm.g8(1201) === 0) si = u167(si + 2);
      si = u167(si + u167(g(2281) << 1) - 2);
      sg(2275, u167(-g(2275) + 2 * g(2297)));
    }
    b.si = si;
    b.di = g(2289);
  }
  function _cga_setup_opaque(vm, b, n, rec, roff, nbytes, mirror) {
    const g = (o) => vm.g16(o), sg = (o, v) => vm.sg16(o, v), mem = vm.mem;
    const w1 = mem.r16(rec + 2);
    const x = mem.r16(n + 12), y = mem.r16(n + 14);
    sg(2275, u167((u167(w1 + 1) >> 2) - nbytes - 1));
    _cga_edges(vm, x, rec, 1);
    let si = roff;
    let ax = u167(u167(g(1195) - y) * (u167(w1 + 1) >> 1));
    if (!mirror) {
      ax = u167(ax + (u167(g(1193) - x) >> 1));
      if (!(ax & 32768)) si = u167(si + (ax >> 1));
      si = u167(si + 6);
    } else {
      ax = u167(ax + (u167(u167(x + w1 - g(1197)) & 65532) >> 1));
      if (!(ax & 32768)) si = u167(si + (ax >> 1));
      si = u167(si + 6);
      if (vm.g8(1201) === 0) si = u167(si + 1);
      si = u167(si - 1 + g(2281));
      sg(2275, u167(-g(2275) + g(2297)));
    }
    b.si = si;
    b.di = g(2289);
  }
  function _cga_masked0(vm, b, mirror) {
    if (!mirror) {
      vm.sg16(2275, vm.g16(2275) + 2);
    } else {
      vm.sg16(2275, vm.g16(2275) - 2);
      b.si = u167(b.si - 2);
      b.down = true;
    }
    for (; ; ) {
      const count = vm.g16(2281);
      for (let i = 0; i < count; i++) {
        const w = b.lodsw();
        const mask = w & 255, pix = w >> 8;
        if (mirror) b.stosb(b.rev(mask) & b.dest() | b.rev(pix));
        else b.stosb(mask & b.dest() | pix);
      }
      if (b.row_done()) return;
      b.next_row(2275);
    }
  }
  function _cga_masked_shift(vm, b, mirror) {
    const k = 2 * vm.g16(2285);
    for (; ; ) {
      const cx = vm.g16(2281);
      b.down = mirror;
      let prev = b.lodsw();
      if (cx) {
        if (vm.g8(1201)) {
          prev = 255;
          b.si = u167(mirror ? b.si + 2 : b.si - 2);
        }
        for (let i = 0; i < cx; i++) {
          const cur = b.lodsw();
          if (mirror) vm.sg16(917, cur);
          b.stosb(_cga_merge(b, cur, prev, k, mirror));
          prev = cur;
        }
      }
      if (vm.g8(1202)) b.stosb(_cga_merge(b, 255, prev, k, mirror));
      if (b.row_done()) {
        b.down = false;
        return;
      }
      b.next_row(2275);
    }
  }
  function _cga_merge(b, cur, prev, k, mirror) {
    const cm = cur & 255, cp = cur >> 8;
    const pm = prev & 255, pp = prev >> 8;
    if (!mirror) {
      const mask2 = (pm << 8 | cm) >> k & 255;
      const pix2 = (pp << 8 | cp) >> k & 255;
      return mask2 & b.dest() | pix2;
    }
    const mask = (cm << 8 | pm) << k >> 8 & 255;
    const pix = (cp << 8 | pp) << k >> 8 & 255;
    return b.rev(mask) & b.dest() | b.rev(pix);
  }
  function _cga_opaque0(vm, b, mirror) {
    const m = b.m;
    if (!mirror) {
      vm.sg16(2275, vm.g16(2275) + 1);
      const movsb = () => {
        m[b.dst + b.di] = m[b.src + b.si];
        b.si = u167(b.si + 1);
        b.di = u167(b.di + 1);
      };
      for (; ; ) {
        let cx = vm.g16(2281);
        if (cx) {
          if (b.di & 1) {
            movsb();
            cx = u167(cx - 1);
          }
          const words2 = 2 * (cx >> 1);
          for (let i = 0; i < words2; i++) movsb();
          if (vm.g16(2281) & 1) movsb();
        }
        if (b.row_done()) return;
        b.next_row(2275);
      }
    }
    vm.sg16(2275, vm.g16(2275) - 1);
    b.si = u167(b.si - 1);
    b.down = true;
    for (; ; ) {
      const count = vm.g16(2281);
      for (let i = 0; i < count; i++) b.stosb(b.rev(b.lodsb()));
      if (b.row_done()) {
        b.down = false;
        return;
      }
      b.next_row(2275);
    }
  }
  function _cga_opaque_shift(vm, b, mirror) {
    const k = 2 * vm.g16(2285);
    const keep_left = 255 << 8 - k & 255;
    const keep_right = 255 >> k;
    for (; ; ) {
      let cx = vm.g16(2281);
      b.down = mirror;
      let al = b.lodsb();
      if (mirror) al = b.rev(al);
      let ah = al;
      if (cx) {
        let first = true;
        while (cx) {
          if (first && vm.g8(1201)) {
            b.stosb(b.dest() & keep_left | al >> k);
          } else {
            al = b.lodsb();
            if (mirror) al = b.rev(al);
            b.stosb((ah << 8 | al) >> k & 255);
            ah = al;
          }
          first = false;
          cx -= 1;
        }
      }
      if (vm.g8(1202)) b.stosb(b.dest() & keep_right | ah << 8 >> k & 255);
      if (b.row_done()) {
        b.down = false;
        return;
      }
      b.next_row(2275);
    }
  }
  function _cga_fill(vm, b) {
    const g = (o) => vm.g16(o), sg = (o, v) => vm.sg16(o, v);
    const left2 = g(1193), right2 = g(1197);
    vm.sg8(1201, s163(left2) > s163(g(1175)) && left2 & 3 ? 1 : 0);
    vm.sg8(1202, s163(right2) < s163(g(1179)) && (right2 & 3) !== 3 ? 1 : 0);
    const colour = vm.g8(1206);
    let al = 65280 >> ((left2 & 3) << 1) & 255;
    vm.sg8(1207, al);
    vm.sg8(1209, ~al & colour);
    al = 255 >> ((right2 & 3) + 1 << 1) & 255;
    vm.sg8(1208, al);
    vm.sg8(1210, ~al & colour);
    sg(2277, 80);
    const width = u167(right2 - left2 + 1);
    sg(2283, width);
    sg(2281, width >> 2);
    let l1 = vm.g8(1201), r1 = vm.g8(1202);
    if (!(s163(g(2281)) > 0)) {
      if (!l1) {
        if (!r1) return;
        sg(2277, g(2277) - 1);
      } else if (!r1) {
        sg(2277, g(2277) - 1);
      } else if (u167((right2 >> 2) - (left2 >> 2))) {
        sg(2277, g(2277) - 2);
      } else {
        sg(2277, g(2277) - 1);
        const a = ~vm.g8(1207) & ~vm.g8(1208) & 255;
        vm.sg8(1210, colour & a);
        vm.sg8(1208, ~a & 255);
        vm.sg8(1201, 0);
      }
    } else {
      sg(2277, g(2277) - g(2281));
      if (!l1) {
        if (r1) sg(2277, g(2277) - 1);
      } else if (!r1) {
        sg(2277, g(2277) - 1);
      } else {
        const ah = 4 - (left2 & 3) & 3;
        vm.sg8(49508, ah);
        if (((right2 & 3) + 1 & 3) + ah > 3) {
          sg(2281, g(2281) - 1);
          sg(2277, g(2277) + 1);
        }
        sg(2277, g(2277) - 2);
      }
    }
    l1 = vm.g8(1201);
    r1 = vm.g8(1202);
    let rows = g(931);
    for (; ; ) {
      if (l1) b.stosb(vm.g8(1207) & b.dest() | vm.g8(1209));
      const count = g(2281);
      for (let i = 0; i < count; i++) b.stosb(colour);
      if (r1) b.stosb(vm.g8(1208) & b.dest() | vm.g8(1210));
      rows = u167(rows - 1);
      if (rows === 0) return;
      b.di = cga_next_row(b.di, g(2277));
    }
  }
  function ega_rgb(value) {
    const i = value & 16 ? 85 : 0;
    const r = (value & 4 ? 170 : 0) + i, b = (value & 1 ? 170 : 0) + i;
    let g = (value & 2 ? 170 : 0) + i;
    if ((value & 23) === 6) g = 85;
    return [r, g, b];
  }
  function ega_attributes(mem, table = EGA_PALETTE_TABLE) {
    const out = [];
    for (let i = 0; i < 16; i++) {
      const b0 = mem.r8(CS + table + 2 * i);
      const b1 = mem.r8(CS + table + 2 * i + 1);
      const ax = b0 << 8 | b1;
      const ah = b0, al = b1;
      let ch = 0;
      if (ah & 7) ch |= 4;
      if (ah & 4) ch |= 16;
      if (al & 112) ch |= 2;
      if (al & 64) ch |= 16;
      if (al & 7) ch |= 1;
      if (al & 4) ch |= 16;
      if (ax === 273 || ax === 546) ch = 16;
      if (ax === 1092) ch = 7;
      if (ax === 1056) ch = 6;
      out.push(ch);
    }
    return out;
  }
  function vga_rgb(b0, b1) {
    return [b0 & 7, b1 >> 4 & 7, b1 & 7].map((level) => Math.floor((level * 8 * 255 + 31) / 63));
  }
  function palette2(mem, dac = null) {
    const out = new Uint8Array(48);
    if (mem.r8(CS + 1059) === 1) {
      let words2 = dac;
      if (words2 == null) {
        words2 = mem.m.slice(CS + 1449, CS + 1449 + 32);
        if (!words2.some((v) => v)) words2 = mem.m.slice(CS + EGA_PALETTE_TABLE, CS + EGA_PALETTE_TABLE + 32);
      }
      for (let i = 0; i < 16; i++) {
        if (2 * i + 1 >= words2.length) throw new IndexError("the palette holds fewer than 16 colours");
        out.set(vga_rgb(words2[2 * i], words2[2 * i + 1]), 3 * i);
      }
      return out;
    }
    const attrs = ega_attributes(mem);
    for (let i = 0; i < 16; i++) out.set(ega_rgb(attrs[i]), 3 * i);
    return out;
  }
  var _Scratch = class {
    constructor(image2) {
      this.mem = new Memory(image2 instanceof Memory ? image2.m : image2);
    }
    g8(o) {
      return this.mem.r8(CS + o);
    }
    g16(o) {
      return this.mem.r16(CS + o);
    }
    sg8(o, v) {
      this.mem.w8(CS + o, v);
    }
    sg16(o, v) {
      this.mem.w16(CS + o, v);
    }
  };
  function views(mem, es = null) {
    es = es == null ? cs_es(mem) : es;
    const out = [];
    let h = mem.r16(CS + 1171);
    while (h && out.length < 64) {
      const v = u167(mem.r16(CS + 1139) + h);
      out.push([h, v]);
      h = mem.r16(es * 16 + u167(v + 4));
    }
    return out;
  }
  function cs_es(mem) {
    return mem.r16(CS + 1141);
  }
  function view_nodes(mem, view, es = null) {
    es = es == null ? cs_es(mem) : es;
    const pseg = mem.r16(CS + 1121) * 16;
    const out = [];
    let n = mem.r16(es * 16 + u167(view + 2));
    const head = n;
    while (n && out.length < 4096) {
      n = mem.r16(pseg + u167(n + 6));
      if (n) out.push(n);
    }
    return [head, out];
  }
  function render(image2, es = null, work = null, display2 = null, whole_windows = false, cga_palette = 1) {
    const vm = new _Scratch(image2);
    const mem = vm.mem;
    es = es == null ? cs_es(mem) : es;
    const cga = vm.g8(1058) === 0;
    let video, clear2, draw2, copy;
    if (cga) {
      video = new CGAVideo();
      const work_seg = vm.g16(1023) * 16;
      set_cga_page(mem, work_seg, work != null ? work : new Uint8Array(64e3));
      set_cga_page(mem, 753664, display2 != null ? display2 : new Uint8Array(64e3));
      vm.sg16(1637, vm.g16(1021));
      vm.sg16(1639, vm.g16(1023));
      [clear2, draw2, copy] = [cga_clear, cga_draw, cga_copy_to_screen2];
    } else {
      video = new EGAVideo();
      if (work != null) video.page(PAGE_WORK).set(work);
      if (display2 != null) video.page(PAGE_DISPLAY).set(display2);
      vm.sg16(1639, PAGE_WORK);
      [clear2, draw2, copy] = [ega_clear, ega_draw, ega_copy_to_screen];
    }
    const pseg = vm.g16(1121) * 16;
    const redraw_rect2 = (r) => {
      const offs = [1175, 1177, 1179, 1181];
      for (let i = 0; i < 4; i++) vm.sg16(offs[i], r[i]);
      vm.sg16(1183, u167(r[2] - r[0] + 1) >> 3);
    };
    for (const [, v] of views(mem, es)) {
      const flags = mem.r8(es * 16 + v), mode = mem.r8(es * 16 + u167(v + 1));
      if (flags & 64) continue;
      const [head, nodes] = view_nodes(mem, v, es);
      if (!head) continue;
      const window2 = [12, 14, 22, 24].map((o) => mem.r16(pseg + head + o));
      const clip = [1213, 1215, 1217, 1219];
      for (let i = 0; i < 4; i++) vm.sg16(clip[i], window2[i]);
      redraw_rect2(window2);
      if (!(mode & 64)) clear2(vm, video);
      const rects = [];
      for (const n of nodes) {
        const a = pseg + n;
        if (mem.r8(a) & 128 || mem.r8(a + 34) & 128 || mem.r16(a + 16) & 32768) continue;
        draw2(vm, video, n);
        rects.push(_node_rect(mem, a, window2));
      }
      if (mode & 32) continue;
      for (const r of whole_windows ? [window2] : rects.filter((r2) => r2)) {
        redraw_rect2(r);
        copy(vm, video);
      }
    }
    if (cga) return [cga_page(mem, 753664), cga_rgb(cga_palette)];
    return [video.page(PAGE_DISPLAY).slice(), palette2(mem)];
  }
  function cga_page(mem, base = 753664) {
    const m = mem.m;
    const out = new Uint8Array(64e3);
    for (let y = 0; y < 200; y++) {
      const row = base + (y & 1 ? 8192 : 0) + 80 * (y >> 1);
      for (let c = 0; c < 80; c++) {
        const byte = m[row + c];
        const o = 320 * y + 4 * c;
        out[o] = byte >> 6 & 3;
        out[o + 1] = byte >> 4 & 3;
        out[o + 2] = byte >> 2 & 3;
        out[o + 3] = byte & 3;
      }
    }
    return out;
  }
  function set_cga_page(mem, base, indices) {
    const m = mem.m;
    for (let y = 0; y < 200; y++) {
      const row = base + (y & 1 ? 8192 : 0) + 80 * (y >> 1);
      for (let c = 0; c < 80; c++) {
        const o = 320 * y + 4 * c;
        m[row + c] = (indices[o] & 3) << 6 | (indices[o + 1] & 3) << 4 | (indices[o + 2] & 3) << 2 | indices[o + 3] & 3;
      }
    }
  }
  function cga_rgb(which = 1) {
    const fg = which === 0 ? [85, 255, 85, 255, 85, 85, 255, 255, 85] : [85, 255, 255, 255, 85, 255, 255, 255, 255];
    const out = new Uint8Array(48);
    out.set(fg, 3);
    return out;
  }
  function _node_rect(mem, a, window2) {
    const [rseg, roff] = follow(mem, mem.r16(a + 10), mem.r16(a + 8));
    const rec = rseg * 16 + roff;
    const x0 = mem.r16(a + 12), y0 = mem.r16(a + 14);
    const x1 = u167(x0 + mem.r16(rec + 2)), y1 = u167(y0 + mem.r16(rec + 4));
    const [wl, wt, wr, wb] = window2.map(s163);
    if (s163(x0) > wr || s163(y0) > wb || s163(x1) < wl || s163(y1) < wt) return null;
    return [Math.max(s163(x0 & 65520), wl), Math.max(s163(y0), wt), Math.min(s163(x1 | 15), wr), Math.min(s163(y1), wb)];
  }
  function to_rgb(indices, pal) {
    const out = new Uint8Array(3 * indices.length);
    for (let i = 0; i < indices.length; i++) {
      const c = 3 * indices[i];
      if (c + 2 >= pal.length) throw new IndexError(`colour index ${indices[i]} outside a palette of ${pal.length / 3} colours`);
      out[3 * i] = pal[c];
      out[3 * i + 1] = pal[c + 1];
      out[3 * i + 2] = pal[c + 2];
    }
    return out;
  }
  register_module("render", render_exports);

  // ../../work/legacy/engine/frame_end.js
  var frame_end_exports = {};
  __export(frame_end_exports, {
    Frame: () => Frame,
    _with_pointer_lock: () => _with_pointer_lock,
    camera_move: () => camera_move2,
    changed_in_group: () => changed_in_group,
    clear: () => clear,
    copy_layer: () => copy_layer,
    copy_to_screen: () => copy_to_screen,
    draw: () => draw,
    finish_group: () => finish_group,
    frame_end: () => frame_end,
    group_start: () => group_start,
    group_walk: () => group_walk,
    idiv32: () => idiv32,
    insert: () => insert,
    layer_check: () => layer_check,
    layer_rows: () => layer_rows,
    lock: () => lock,
    node_changed: () => node_changed,
    node_new: () => node_new,
    node_removed: () => node_removed,
    overlap: () => overlap,
    pointer_node: () => pointer_node,
    project: () => project,
    project_insert: () => project_insert,
    record: () => record,
    rect_union: () => rect_union,
    redraw: () => redraw,
    redraw_rect: () => redraw_rect,
    removed_in_group: () => removed_in_group,
    rotate: () => rotate,
    s16: () => s164,
    s8: () => s8,
    sar16: () => sar16,
    shift32: () => shift32,
    store_projection: () => store_projection,
    target_layer: () => target_layer,
    target_screen: () => target_screen,
    u16: () => u168,
    unlink: () => unlink,
    unlock: () => unlock,
    view_clip: () => view_clip,
    view_update: () => view_update,
    whole_window: () => whole_window
  });
  function u168(v) {
    return v & 65535;
  }
  function s164(v) {
    v &= 65535;
    return v & 32768 ? v - 65536 : v;
  }
  function s8(v) {
    v &= 255;
    return v & 128 ? v - 256 : v;
  }
  function sar16(v, n) {
    n &= 31;
    return u168(s164(v) >> Math.min(n, 16));
  }
  var Frame = class {
    constructor(vm, video) {
      this.vm = vm;
      this.mem = vm.mem;
      this.video = video;
      this.pseg = vm.g16(1121) * 16;
      this.vseg = vm.es * 16;
      this.si = vm.g16(1097);
    }
    // globals
    g8(o) {
      return this.mem.r8(CS + o);
    }
    g16(o) {
      return this.mem.r16(CS + o);
    }
    sg8(o, v) {
      this.mem.w8(CS + o, v);
    }
    sg16(o, v) {
      this.mem.w16(CS + o, v);
    }
    // display nodes (offsets in the pool segment)
    n8(node, o) {
      return this.mem.r8(this.pseg + u168(node + o));
    }
    n16(node, o) {
      return this.mem.r16(this.pseg + u168(node + o));
    }
    sn8(node, o, v) {
      this.mem.w8(this.pseg + u168(node + o), v);
    }
    sn16(node, o, v) {
      this.mem.w16(this.pseg + u168(node + o), v);
    }
    // view records (offsets in MAIN's segment)
    v8(view, o) {
      return this.mem.r8(this.vseg + u168(view + o));
    }
    v16(view, o) {
      return this.mem.r16(this.vseg + u168(view + o));
    }
    sv8(view, o, v) {
      this.mem.w8(this.vseg + u168(view + o), v);
    }
    sv16(view, o, v) {
      this.mem.w16(this.vseg + u168(view + o), v);
    }
    view(handle) {
      return u168(this.g16(1139) + handle);
    }
    /** The drawing loops skip a node whose state is negative (new, not yet projected), whose
     * mirror byte +0x22 is negative or whose depth +0x10 is negative (behind the camera). */
    hidden_or_new(node) {
      return this.n8(node, 0) & 128 || this.n8(node, 34) & 128 || this.n16(node, 16) & 32768;
    }
  };
  function frame_end(vm, video = null) {
    if (video == null) {
      video = vm.video ?? null;
      if (video == null) {
        video = video_for(vm);
        vm.video = video;
      }
    }
    const f = new Frame(vm, video || null);
    f.sg8(1299, 0);
    target_screen(f);
    let handle = f.g16(1171);
    while (handle) {
      const view = f.view(handle);
      f.sg16(945, view);
      f.sg16(947, vm.es);
      const head = f.v16(view, 2);
      f.sg16(919, head);
      view_update(f, view, head);
      handle = f.v16(view, 4);
    }
    f.sg8(1222, 0);
    if (f.g8(1204) === 0 && f.g8(1131) !== 0) pointer_node(f);
  }
  function target_screen(f) {
    f.sg16(1637, f.g16(1021));
    f.sg16(1639, f.g16(1023));
    for (let k = 0; k < 5; k++) f.sg16(1641 + 2 * k, f.g16(1651 + 2 * k));
  }
  function target_layer(f) {
    f.sg16(1637, f.g16(1621));
    f.sg16(1639, f.g16(1623));
    for (let k = 0; k < 5; k++) f.sg16(1641 + 2 * k, f.g16(1627 + 2 * k));
  }
  function camera_move2(f, view) {
    for (const k of [22, 24, 26]) f.sv16(view, k, f.v16(view, k) + f.v16(view, k + 20));
    for (const k of [42, 44, 46]) f.sv16(view, k, 0);
    let node = f.g16(919);
    for (; ; ) {
      node = f.n16(node, 6);
      if (node === 0) break;
      if (f.n8(node, 0) === 0) f.sn8(node, 0, 2);
    }
    f.sv8(view, 0, f.v8(view, 0) & 127);
  }
  function view_update(f, view, head) {
    f.sg8(1221, 0);
    f.sg16(933, f.g16(1119));
    if (f.g8(1222) || f.v8(view, 0) & 128) camera_move2(f, view);
    f.sg8(1612, f.v8(view, 1) & 4 ? 1 : 0);
    if (f.v8(view, 1) & 16) {
      whole_window(f, view, head);
      return;
    }
    let node = head;
    for (; ; ) {
      const prev = node;
      node = f.n16(u168(node + f.g16(933)), 6);
      if (node === 0) return;
      f.sg8(1173, 0);
      const state = f.n8(node, 0);
      if (state === 0) continue;
      f.sg8(981, 0);
      f.sg8(1221, 1);
      f.sg8(1614, 0);
      if (state === 2) node = node_changed(f, node, prev, head);
      else if (state === 255) node = node_new(f, node, prev, head);
      else node = node_removed(f, node, prev, head);
    }
  }
  function whole_window(f, view, head) {
    const x0 = f.v16(view, 14), y0 = f.v16(view, 16);
    f.sg16(1213, x0);
    f.sg16(1215, y0);
    f.sg16(1175, x0);
    f.sg16(1177, y0);
    const x1 = u168(x0 + f.v16(view, 18)), y1 = u168(y0 + f.v16(view, 20));
    f.sg16(1217, x1);
    f.sg16(1219, y1);
    f.sg16(1179, x1);
    f.sg16(1181, y1);
    f.sg16(1183, u168(x1 - f.g16(1175) + 1) >> 3);
    if (!(f.v8(view, 1) & 64)) clear(f);
    let node = head;
    for (; ; ) {
      const prev = node;
      node = f.n16(node, 6);
      if (node === 0) break;
      const state = f.n8(node, 0);
      if (state === 0) continue;
      if (state === 1) {
        f.sn16(prev, 6, f.n16(node, 6));
        f.sn16(node, 4, f.g16(1123));
        f.sg16(1123, node);
      } else {
        project(f, node);
        f.sn16(prev, 6, f.n16(node, 6));
        store_projection(f, node);
        insert(f, node, head);
      }
      node = prev;
    }
    let handle = f.g16(1171);
    while (handle) {
      const v = f.view(handle);
      const nxt = f.v16(v, 4);
      if (f.v8(v, 0) & 64) {
        handle = nxt;
        continue;
      }
      const h = f.v16(v, 2);
      if (h) {
        view_clip(f, h);
        if (f.g8(1211)) {
          let n = h;
          for (; ; ) {
            n = f.n16(n, 6);
            if (n === 0) break;
            if (!f.hidden_or_new(n)) draw(f, n);
          }
        }
      }
      handle = nxt;
    }
    copy_to_screen(f);
  }
  function group_start(f, node) {
    f.sg16(929, f.n16(node, 30));
    f.sg16(1193, 32767);
    f.sg16(1195, 32767);
    f.sg16(1197, 32768);
    f.sg16(1199, 32768);
  }
  function layer_check(f, node) {
    if (f.g8(1612) && s164(f.g16(1625)) <= s164(f.n16(node, 16))) f.sg8(1614, 1);
  }
  function unlink(f, node, prev) {
    f.sn16(prev, 6, f.n16(node, 6));
  }
  function store_projection(f, node) {
    f.sn16(node, 8, f.g16(1241));
    f.sn16(node, 10, f.g16(1243));
    f.sn16(node, 12, f.g16(1245));
    f.sn16(node, 14, f.g16(1247));
    f.sn16(node, 16, f.g16(1249));
    f.sn8(node, 34, f.g8(1251));
  }
  function project_insert(f, node, prev, head) {
    project(f, node);
    unlink(f, node, prev);
    store_projection(f, node);
    rect_union(f, node);
    insert(f, node, head);
    return prev;
  }
  function changed_in_group(f, node, prev, head) {
    rect_union(f, node);
    layer_check(f, node);
    return project_insert(f, node, prev, head);
  }
  function removed_in_group(f, node, prev, head) {
    rect_union(f, node);
    unlink(f, node, prev);
    f.sn16(node, 4, f.g16(1123));
    f.sg16(1123, node);
    layer_check(f, node);
    return prev;
  }
  function group_walk(f, node, head) {
    for (; ; ) {
      const prev = node;
      node = f.n16(node, 6);
      if (node === 0) return;
      if (f.g16(929) !== f.n16(node, 30)) continue;
      const state = f.n8(node, 0);
      if (state === 0) continue;
      if (state & 128) node = project_insert(f, node, prev, head);
      else if (state === 2) node = changed_in_group(f, node, prev, head);
      else node = removed_in_group(f, node, prev, head);
    }
  }
  function finish_group(f, node, prev, head) {
    f.sg8(1173, 1);
    redraw(f, node, head);
    return prev;
  }
  function node_new(f, node, prev, head) {
    group_start(f, node);
    const after = project_insert(f, node, prev, head);
    if (f.g16(929) & 32768) return finish_group(f, node, prev, head);
    group_walk(f, after, head);
    return finish_group(f, node, prev, head);
  }
  function node_removed(f, node, prev, head) {
    group_start(f, node);
    const after = removed_in_group(f, node, prev, head);
    if (f.g16(929) & 32768) return finish_group(f, node, prev, head);
    group_walk(f, after, head);
    return finish_group(f, node, prev, head);
  }
  function node_changed(f, node, prev, head) {
    group_start(f, node);
    if (!(f.g16(929) & 32768)) {
      const after = changed_in_group(f, node, prev, head);
      group_walk(f, after, head);
      return finish_group(f, node, prev, head);
    }
    layer_check(f, node);
    project(f, node);
    if (overlap(f, node)) {
      unlink(f, node, prev);
      store_projection(f, node);
      insert(f, node, head);
      redraw(f, node, head);
      return prev;
    }
    unlink(f, node, prev);
    redraw(f, node, head);
    store_projection(f, node);
    insert(f, node, head);
    redraw(f, node, head);
    return prev;
  }
  function insert(f, node, head) {
    const depth = s164(f.n16(node, 16));
    const prio = s8(f.n8(node, 32));
    const slot = s8(f.n8(node, 1));
    let pos = head;
    if (f.g8(1612) && node !== f.g16(1615)) {
      if (depth < s164(f.g16(1625))) pos = f.g16(1615);
      else f.sg8(1614, 1);
    }
    let before;
    for (; ; ) {
      before = pos;
      pos = f.n16(pos, 6);
      if (pos === 0) break;
      if (f.n8(pos, 0) & 128) continue;
      const d = s164(f.n16(pos, 16));
      if (depth !== d) {
        if (depth > d) break;
        continue;
      }
      const p = s8(f.n8(pos, 32));
      if (prio !== p) {
        if (prio > p) break;
        continue;
      }
      const s = s8(f.n8(pos, 1));
      if (slot !== s) {
        if (slot > s) break;
        continue;
      }
      if (f.n8(node, 0) === 255) break;
    }
    f.sn16(node, 6, pos);
    f.sn16(before, 6, node);
    f.sn8(node, 0, 0);
  }
  function record(f, seg, off) {
    return follow(f.mem, seg, off);
  }
  function rect_union(f, node) {
    if (f.n16(node, 16) & 32768) return;
    const [rseg, roff] = record(f, f.n16(node, 10), f.n16(node, 8));
    const rec = rseg * 16 + roff;
    let x = f.n16(node, 12);
    if (s164(x) <= s164(f.g16(1193))) f.sg16(1193, x);
    x = u168(x + f.mem.r16(rec + 2));
    if (s164(x) >= s164(f.g16(1197))) f.sg16(1197, x);
    let y = f.n16(node, 14);
    if (s164(y) <= s164(f.g16(1195))) f.sg16(1195, y);
    y = u168(y + f.mem.r16(rec + 4));
    if (s164(y) >= s164(f.g16(1199))) f.sg16(1199, y);
  }
  function overlap(f, node) {
    const [oseg, ooff] = record(f, f.n16(node, 10), f.n16(node, 8));
    f.sg16(961, ooff);
    f.sg16(963, oseg);
    const [nseg, noff] = record(f, f.g16(1243), f.g16(1241));
    f.sg16(957, noff);
    f.sg16(959, nseg);
    const old = oseg * 16 + ooff, nw = nseg * 16 + noff;
    const r162 = (a) => f.mem.r16(a);
    const nx = f.g16(1245), ny = f.g16(1247);
    let ok = !(f.n16(node, 16) & 32768);
    let ox, oy, nright, nbottom, oright, obottom;
    if (ok) {
      ox = f.n16(node, 12);
      oy = f.n16(node, 14);
      nright = u168(nx + r162(nw + 2));
      nbottom = u168(ny + r162(nw + 4));
      oright = u168(ox + r162(old + 2));
      obottom = u168(oy + r162(old + 4));
      ok = s164(ox) <= s164(nright) && s164(oy) <= s164(nbottom) && s164(oright) >= s164(nx) && s164(obottom) >= s164(ny);
    }
    if (!ok) {
      f.sg8(1173, 0);
      return false;
    }
    f.sg16(1193, s164(ox) > s164(nx) ? nx : ox);
    f.sg16(1195, s164(oy) > s164(ny) ? ny : oy);
    f.sg16(1197, s164(oright) < s164(nright) ? nright : oright);
    f.sg16(1199, s164(obottom) < s164(nbottom) ? nbottom : obottom);
    f.sg8(1173, 1);
    return true;
  }
  function redraw_rect(f, node, head) {
    if (f.g8(1173) === 0) {
      if (f.n16(node, 16) & 32768) return false;
      const [rseg, roff] = record(f, f.n16(node, 10), f.n16(node, 8));
      const rec = rseg * 16 + roff;
      const x = f.n16(node, 12), y = f.n16(node, 14);
      f.sg16(1193, x);
      f.sg16(1195, y);
      f.sg16(1197, u168(x + f.mem.r16(rec + 2)));
      f.sg16(1199, u168(y + f.mem.r16(rec + 4)));
    }
    const left2 = s164(f.n16(head, 12)), top = s164(f.n16(head, 14));
    const right2 = s164(f.n16(head, 22)), bottom = s164(f.n16(head, 24));
    if (s164(f.g16(1193)) > right2 || s164(f.g16(1195)) > bottom || s164(f.g16(1197)) < left2 || s164(f.g16(1199)) < top) {
      return false;
    }
    let v = f.g16(1193) & 65520;
    f.sg16(1175, s164(v) >= left2 ? v : left2);
    v = f.g16(1195);
    f.sg16(1177, s164(v) >= top ? v : top);
    v = f.g16(1197) | 15;
    f.sg16(1179, s164(v) <= right2 ? v : right2);
    v = f.g16(1199);
    f.sg16(1181, s164(v) <= bottom ? v : bottom);
    f.sg16(1183, u168(f.g16(1179) - f.g16(1175) + 1) >> 3);
    f.sg16(1185, 0);
    f.sg16(1187, f.g16(2301));
    return true;
  }
  function view_clip(f, head) {
    f.sg8(1211, 0);
    const wl = f.n16(head, 12);
    f.sg16(913, wl);
    if (s164(wl) > s164(f.g16(1179))) return;
    const wt = f.n16(head, 14);
    f.sg16(915, wt);
    if (s164(wt) > s164(f.g16(1181))) return;
    const wr = f.n16(head, 22);
    f.sg16(917, wr);
    if (s164(wr) < s164(f.g16(1175))) return;
    const wb = f.n16(head, 24);
    f.sg16(919, wb);
    if (s164(wb) < s164(f.g16(1177))) return;
    const r = (o) => f.g16(o);
    f.sg16(1213, s164(wl) >= s164(r(1175)) ? wl : r(1175));
    f.sg16(1215, s164(wt) >= s164(r(1177)) ? wt : r(1177));
    f.sg16(1217, s164(wr) <= s164(r(1179)) ? wr : r(1179));
    f.sg16(1219, s164(wb) <= s164(r(1181)) ? wb : r(1181));
    f.sg8(1211, 1);
  }
  function layer_rows(f) {
    const top = s164(f.g16(1215)), bottom = s164(f.g16(1219));
    const ltop = s164(f.g16(1629)), lbottom = s164(f.g16(1633));
    if (top >= ltop) {
      if (bottom <= lbottom) f.sg8(1613, 1);
      else if (top <= lbottom) f.sg8(1613, 255);
    } else if (bottom >= ltop) {
      f.sg8(1613, 255);
    }
  }
  function redraw(f, node, head) {
    const view = f.g16(945);
    const vseg = f.g16(947) * 16;
    if (f.mem.r8(vseg + view) & 64) return;
    f.sg8(1212, 0);
    if (!redraw_rect(f, node, head)) return;
    let si = f.si;
    let handle = f.g16(1171);
    while (handle) {
      const v = f.view(handle);
      const nxt = f.v16(v, 4);
      if (f.v8(v, 0) & 64) {
        handle = nxt;
        continue;
      }
      const h = f.v16(v, 2);
      if (h === 0) {
        handle = nxt;
        continue;
      }
      view_clip(f, h);
      if (!f.g8(1211)) {
        handle = nxt;
        continue;
      }
      f.sg8(1613, 0);
      if (f.v8(v, 1) & 4) layer_rows(f);
      if (!(f.v8(v, 1) & 64)) clear(f);
      const layer = f.g8(1613);
      let n = h;
      if (layer === 1) {
        const marker = f.g16(1615);
        si = marker;
        if (f.g8(1614) === 0) {
          copy_layer(f);
          n = marker;
        } else {
          target_layer(f);
        }
      } else if (layer & 128 && f.g8(1612) && f.g8(1614)) {
        si = f.g16(1615);
        const top = f.g16(1215), bottom = f.g16(1219);
        target_layer(f);
        let d = h;
        for (; ; ) {
          d = f.n16(d, 6);
          if (d === 0 || d === si) break;
          if (!f.hidden_or_new(d)) draw(f, d);
        }
        f.sg16(1219, bottom);
        f.sg16(1215, top);
        target_screen(f);
        copy_layer(f);
      }
      for (; ; ) {
        n = f.n16(n, 6);
        if (n === 0) break;
        if (f.g8(1611) && n === si) {
          target_screen(f);
          copy_layer(f);
          continue;
        }
        if (!f.hidden_or_new(n)) draw(f, n);
      }
      handle = nxt;
    }
    if (f.g8(1131)) {
      const d = f.g16(1129);
      if (!(f.n8(d, 0) & 128)) {
        f.sg16(1213, f.g16(1175));
        f.sg16(1215, f.g16(1177));
        f.sg16(1217, f.g16(1179));
        draw(f, d);
      }
    }
    if (!(f.mem.r8(vseg + u168(view + 1)) & 32)) copy_to_screen(f);
  }
  function pointer_node(f) {
    f.sg8(1173, 0);
    const node = u168(f.g16(1119) + f.g16(1129));
    const head = f.g16(1125);
    const state = f.n8(node, 0);
    if (state === 0 || state === 254) return;
    if (state === 2) {
      f.sg16(1241, f.n16(node, 18));
      f.sg16(1243, f.n16(node, 20));
      f.sg8(1241, 0);
      f.sg16(1245, f.n16(node, 22));
      f.sg16(1247, f.n16(node, 24));
      f.sg16(1249, 0);
      if (!overlap(f, node)) {
        f.sn8(node, 0, 255);
        redraw(f, node, head);
      }
    } else if (state === 1) {
      f.sn8(node, 0, 254);
      redraw(f, node, head);
      return;
    } else if (state !== 255) {
      return;
    }
    f.sn8(node, 34, f.n8(node, 35));
    f.sn16(node, 8, f.n16(node, 18));
    f.sn16(node, 10, f.n16(node, 20));
    f.sn16(node, 12, f.n16(node, 22));
    f.sn16(node, 14, f.n16(node, 24));
    f.sn8(node, 0, 0);
    redraw(f, node, head);
  }
  function rotate(f, view, ax, cx, dx) {
    if (!(f.v8(view, 1) & 128)) {
      return [ax, u168(s8(f.v8(view, 36)) * s164(cx) - dx), cx];
    }
    f.sg16(915, ax);
    f.sg16(921, ax);
    f.sg16(917, cx);
    f.sg16(919, dx);
    const d = [s164(ax), s164(cx), s164(dx)];
    const out = [];
    for (const row of [32, 35, 38]) {
      let acc = 0;
      for (let k = 0; k < 3; k++) {
        acc = u168(acc + s8(f.v8(view, row + k)) * d[k]);
        if (row === 32) f.sg16(921, acc);
        else if (row === 38) f.sg16(913, acc);
      }
      out.push(acc);
    }
    return [out[0], out[1], out[2]];
  }
  function shift32(v, n) {
    if (n >= 32) return 0;
    return s164(v) * 2 ** n >>> 0;
  }
  function idiv32(num, div) {
    const n = num & 2147483648 ? num - 2 ** 32 : num;
    const d = s164(div);
    let q = floordiv(Math.abs(n), Math.abs(d));
    if (n < 0 !== d < 0) q = -q;
    if (!(-32768 <= q && q <= 32767)) throw new ZeroDivisionError("divide overflow in the projection (0x26e2)");
    return u168(q);
  }
  function project(f, node) {
    const view = f.view(f.n16(node, 2));
    f.sg8(1251, f.n8(node, 35));
    let ax = u168(f.n16(node, 22) - f.v16(view, 22));
    let cx = u168(f.n16(node, 24) - f.v16(view, 24));
    let dx = u168(f.n16(node, 26) - f.v16(view, 26));
    f.sg16(953, ax);
    f.sg16(921, ax);
    f.sg16(957, cx);
    f.sg16(923, cx);
    f.sg16(925, dx);
    [ax, cx, dx] = rotate(f, view, ax, cx, dx);
    f.sg16(921, ax);
    f.sg16(923, cx);
    f.sg16(925, dx);
    f.sg16(919, 0);
    const persp = s8(f.v8(view, 29));
    f.sg16(913, persp);
    if (persp >= 0 && !(f.n8(node, 28) & 128)) {
      const x32 = shift32(f.g16(921), persp);
      f.sg16(953, x32);
      f.sg16(955, x32 >>> 16);
      const y32 = shift32(f.g16(923), persp);
      f.sg16(957, y32);
      f.sg16(959, y32 >>> 16);
      if (f.g16(925) === 0) f.sg16(925, 1);
      const z = f.g16(925);
      f.sg16(923, idiv32(y32, z));
      f.sg16(921, idiv32(x32, z));
      let level = sar16(z, f.n8(node, 28));
      level = s164(level) + s8(f.n8(node, 29));
      if (u168(level) & 32768) {
        f.sg16(919, 0);
      } else {
        const top = u168(s8(f.v8(view, 30)));
        f.sg16(927, top);
        f.sg16(919, u168(Math.min(level, top) << 2));
      }
    }
    const shift = f.v8(view, 28);
    f.sg16(921, u168(sar16(f.g16(921), shift) + f.v16(view, 10)));
    f.sg16(923, u168(sar16(f.g16(923), shift) + f.v16(view, 12)));
    const tseg = f.n16(node, 20), toff = f.n16(node, 18);
    f.sg16(913, tseg);
    let entry = u168(toff + f.g16(919));
    let [rseg, roff] = follow(f.mem, tseg, entry);
    let rec = rseg * 16 + roff;
    if (f.mem.r8(rec) === 3) {
      const dxo = f.mem.r16(rec + 4);
      if (f.n8(node, 35)) f.sg16(921, f.g16(921) - dxo);
      else f.sg16(921, f.g16(921) + dxo);
      f.sg16(923, f.g16(923) + f.mem.r16(rec + 6));
      const index = f.mem.r16(rec + 2);
      if (f.mem.r8(rec + 1)) f.sg8(1251, f.g8(1251) ^ 1);
      entry = u168(entry + u168(index << 2));
      [rseg, roff] = follow(f.mem, f.g16(913), entry);
      rec = rseg * 16 + roff;
    }
    ax = entry;
    let cl = f.n8(node, 36);
    if (cl) {
      const bias = f.n8(node, 37);
      if (!(bias & 128)) {
        ax = f.g16(919) >> 2;
        const al = ax & 255;
        if (al > bias) {
          const dl = f.g16(927) - bias & 255;
          if (dl && !(dl & 128)) {
            const prod = (al - bias & 255) * cl;
            const q = Math.floor(prod / dl), r = prod % dl;
            if (q > 255) throw new ZeroDivisionError("divide overflow in the snapping (0x283e)");
            ax = r << 8 | q;
            cl = r;
          }
        }
      }
      const n = cl & 31;
      const x = f.g16(921);
      f.sg16(921, n < 16 ? u168(x >> n << n) : 0);
    }
    f.sg16(1241, ax);
    f.sg16(1243, f.g16(913));
    f.sg16(921, f.g16(921) - (f.mem.r16(rec + 2) >> 1));
    f.sg16(923, f.g16(923) - (f.mem.r16(rec + 4) >> 1));
    f.sg16(1245, f.g16(921));
    f.sg16(1247, f.g16(923));
    f.sg16(1249, f.g16(925));
  }
  function lock(f) {
    if (f.g8(1058)) f.sg8(1133, 0);
  }
  function unlock(f) {
    if (f.g8(1058)) f.sg8(1133, 255);
  }
  function _with_pointer_lock(f, fn) {
    if (!(f.g8(1132) & 128)) {
      lock(f);
      fn();
      unlock(f);
    } else {
      fn();
    }
  }
  function clear(f) {
    if (f.g8(1058) === 0) cga_clear(f.vm, f.video);
    else _with_pointer_lock(f, () => ega_clear(f.vm, f.video));
  }
  function draw(f, node) {
    if (f.g8(1058) === 0) cga_draw(f.vm, f.video, node);
    else _with_pointer_lock(f, () => ega_draw(f.vm, f.video, node));
  }
  function copy_layer(f) {
    if (f.g8(1058) === 0) cga_copy_layer(f.vm, f.video);
    else _with_pointer_lock(f, () => ega_copy_layer(f.vm, f.video));
  }
  function copy_to_screen(f) {
    const shown = !(f.g8(1132) & 128);
    if (f.g8(1058) === 0) {
      cga_copy_to_screen2(f.vm, f.video);
      return;
    }
    if (shown) {
      lock(f);
      const hit = pointer_overlaps(f.vm);
      f.sg8(1309, hit);
      if (hit) pointer_hide(f.vm, f.video);
    }
    ega_copy_to_screen(f.vm, f.video);
    if (shown) {
      if (f.g8(1309)) pointer_show(f.vm, f.video);
      unlock(f);
    }
  }
  register_module("frame_end", frame_end_exports);

  // ../../work/legacy/engine/interrupts.js
  var interrupts_exports = {};
  __export(interrupts_exports, {
    CALIBRATION_HANDLER: () => CALIBRATION_HANDLER,
    CHANNELS: () => CHANNELS2,
    CODE_SEG: () => CODE_SEG2,
    DAY_TICKS: () => DAY_TICKS,
    HELD_KEYS: () => HELD_KEYS,
    KEYBOARD_HANDLER: () => KEYBOARD_HANDLER,
    KEY_TABLE: () => KEY_TABLE,
    LAST_KEY: () => LAST_KEY,
    LOCK_KEYS: () => LOCK_KEYS,
    PLAYER_TICK_RELOAD: () => PLAYER_TICK_RELOAD,
    SHIFT_KEYS: () => SHIFT_KEYS,
    TIMER_HANDLER: () => TIMER_HANDLER,
    _Globals: () => _Globals,
    bios_keyboard: () => bios_keyboard,
    bios_timer: () => bios_timer,
    calibration_tick: () => calibration_tick,
    channel_output: () => channel_output,
    channel_step: () => channel_step,
    dispatch_timer: () => dispatch_timer,
    key_event: () => key_event,
    loudest_channel: () => loudest_channel,
    memory_of: () => memory_of,
    mouse_position: () => mouse_position,
    pointer_follow: () => pointer_follow,
    s8: () => s82,
    sample_tick: () => sample_tick,
    timer_tick: () => timer_tick,
    timer_vector: () => timer_vector,
    u16: () => u169
  });
  var CODE_SEG2 = CS >> 4;
  var CHANNELS2 = [[2303, 0], [2317, 1], [2331, 2]];
  var TIMER_HANDLER = 28897;
  var CALIBRATION_HANDLER = 34219;
  var KEYBOARD_HANDLER = 30902;
  var KEY_TABLE = 1931;
  var HELD_KEYS = 1675;
  var LAST_KEY = 1673;
  var PLAYER_TICK_RELOAD = 23850;
  function u169(v) {
    return v & 65535;
  }
  function s82(v) {
    v &= 255;
    return v >= 128 ? v - 256 : v;
  }
  function memory_of(x) {
    if (x instanceof VM) return x.mem;
    if (x instanceof Memory) return x;
    if (x instanceof Uint8Array) return Memory.wrap(x);
    throw new EngineTypeError("expected a VM, a Memory or a Uint8Array");
  }
  var _Globals = class {
    constructor(mem) {
      this.mem = mem;
    }
    g8(o) {
      return this.mem.r8(CS + u169(o));
    }
    g16(o) {
      return this.mem.r16(CS + u169(o));
    }
    sg8(o, v) {
      this.mem.w8(CS + u169(o), v);
    }
    sg16(o, v) {
      this.mem.w16(CS + u169(o), v);
    }
  };
  function timer_vector(mem) {
    return [mem.r16(34), mem.r16(32)];
  }
  function timer_tick(x) {
    const vm = x instanceof VM ? x : null;
    const g = new _Globals(memory_of(x));
    const count = g.g8(1299) + 1 & 255;
    g.sg8(1299, count ? count : 255);
    loudest_channel(g);
    for (const [di, n] of CHANNELS2) {
      const state = g.g8(di);
      if (state && !(state & 128)) channel_step(g, di, n);
    }
    pointer_follow(g, vm);
    const left2 = g.g8(1296) - 1 & 255;
    g.sg8(1296, left2);
    if (left2) return false;
    g.sg8(1296, g.g8(1297));
    return g.g8(1346) === 0;
  }
  function loudest_channel(g) {
    let best = g.g8(2304);
    g.sg8(1345, 0);
    if (s82(best) < s82(g.g8(2318))) {
      best = g.g8(2318);
      g.sg8(1345, 1);
    }
    if (s82(best) < s82(g.g8(2332))) g.sg8(1345, 2);
  }
  function channel_step(g, di, n) {
    const dur = u169(g.g16(di + 4) - 1);
    g.sg16(di + 4, dur);
    let stop = dur === 0;
    if (!stop) {
      const vol = u169(g.g16(di + 6) + g.g16(di + 8));
      if (vol & 32768) {
        stop = true;
      } else {
        g.sg16(di + 6, vol);
        const pitch = u169(g.g16(di + 10) + g.g16(di + 12));
        if (pitch & 32768) {
          stop = true;
        } else {
          g.sg16(di + 10, pitch);
        }
      }
    }
    if (stop) {
      g.sg16(di + 6, 0);
      g.sg16(di + 10, 0);
      g.sg8(di + 1, 0);
      g.sg8(di + 2, 0);
      g.sg8(di, 0);
    }
    channel_output(g, di, n);
  }
  function channel_output(g, di, n) {
    if (g.g8(1396) || n !== g.g8(1345)) return;
    if (!g.g8(34784)) return;
    const volume = g.g8(di + 7);
    if (volume !== g.g8(36214)) g.sg8(36214, volume);
    const pitch = g.g16(di + 10) >> 3;
    if (pitch !== g.g16(36212)) g.sg16(36212, pitch);
    const mode = g.g8(di + 2);
    if (mode !== g.g8(36215)) {
      g.sg8(36215, mode);
      if (mode === 0) {
        g.sg8(36214, 255);
        g.sg16(36212, 65535);
      }
    }
  }
  function mouse_position(g, vm) {
    if (g.g8(1308)) return [65535, 65535, 65535];
    let [x, y, buttons] = vm != null ? mouse_registers(vm) : [0, 0, 0];
    if (g.g8(1058) !== 1) x >>= 1;
    if (g.g8(1058) === 0) {
      x = u169(x + 1);
      y = u169(y + 1);
    }
    return [x, y, buttons];
  }
  function pointer_follow(g, vm) {
    if (g.g8(1058) === 0 || g.g8(1132) & 128) return;
    g.sg8(1133, g.g8(1133) + 1);
    if (g.g8(1133) === 0) {
      const [x, y] = mouse_position(g, vm);
      if (x !== g.g16(1311) || y !== g.g16(1313)) {
        const hide = vm == null ? null : vm.pointer_hide ?? null;
        if (hide) hide();
        g.sg16(1311, x);
        g.sg16(1313, y);
        const show2 = vm == null ? null : vm.pointer_show ?? null;
        if (show2) show2();
      }
    }
    g.sg8(1133, g.g8(1133) - 1);
  }
  function calibration_tick(vm) {
    const low = pit_byte(vm);
    vm.sg16(1319, low | pit_byte(vm) << 8);
    return true;
  }
  function sample_tick(x) {
    const mem = memory_of(x);
    const [seg, p] = timer_vector(mem);
    const base = seg * 16;
    function r162(k) {
      return mem.r16(base + u169(p + k));
    }
    function w162(k, v) {
      mem.w16(base + u169(p + k), v);
    }
    const word = r162(2);
    let pattern = word >> 8;
    const carry = pattern >> 7;
    pattern = (pattern << 1 | carry) & 255;
    if (!carry) {
      mem.w8(base + u169(p + 3), pattern);
    } else {
      const ptr = r162(12);
      const value = mem.r8(base + ptr);
      if (value) {
        w162(2, value | pattern << 8);
        w162(12, ptr + 1);
      } else {
        w162(12, p + 128);
        const count = u169(r162(96) - 1);
        w162(96, count);
        if (count === 0) {
          const vm = x instanceof VM ? x : new VM(mem, 0);
          speaker_stop(vm);
          return "stopped";
        }
        if (count & 32768) w162(96, count + 1);
      }
    }
    const step = r162(100), counter = r162(102);
    w162(102, counter - step);
    if (counter >= step) return "play";
    w162(102, PLAYER_TICK_RELOAD);
    return timer_tick(x) ? "tick+bios" : "tick";
  }
  function dispatch_timer(x) {
    const mem = memory_of(x);
    const [seg, off] = timer_vector(mem);
    if (seg === CODE_SEG2 && off === TIMER_HANDLER) return timer_tick(x);
    if (seg === CODE_SEG2 && off === CALIBRATION_HANDLER) {
      const vm = x instanceof VM ? x : new VM(mem, 0);
      return calibration_tick(vm);
    }
    const g = new _Globals(mem);
    if (g.g8(34787)) return sample_tick(x) === "tick+bios";
    throw new NotImplementedError(`timer vector ${hex(seg, 4)}:${hex(off, 4)} is not a handler of the game`);
  }
  var DAY_TICKS = 1573040;
  function bios_timer(x) {
    const mem = memory_of(x);
    let t = mem.r16(1132) + mem.r16(1134) * 65536 + 1;
    if (t >= DAY_TICKS) {
      t = 0;
      mem.w8(1136, 1);
    }
    mem.w16(1132, t & 65535);
    mem.w16(1134, t >> 16);
  }
  function key_event(x, scancode, down = true) {
    const mem = memory_of(x);
    const g = new _Globals(mem);
    const al = (down ? scancode : scancode | 128) & 255;
    const bx = u169((al & 127) - 1);
    if (!(al & 128)) {
      g.sg8(HELD_KEYS + bx, 1);
      if (bx < 112) {
        const key2 = g.g8(KEY_TABLE + bx);
        if (key2 !== 254) g.sg8(LAST_KEY, key2);
      }
    } else {
      g.sg8(HELD_KEYS + bx, 0);
      if (g.g8(KEY_TABLE + bx) !== 254) g.sg8(LAST_KEY, 0);
    }
    mem.w16(1050, mem.r16(1052));
    return true;
  }
  var SHIFT_KEYS = /* @__PURE__ */ new Map([[54, 1], [42, 2], [29, 4], [56, 8]]);
  var LOCK_KEYS = /* @__PURE__ */ new Map([[70, 16], [69, 32], [58, 64], [82, 128]]);
  function bios_keyboard(x, scancode, down = true) {
    const mem = memory_of(x);
    let flags = mem.r8(1047);
    const code = scancode & 127;
    if (SHIFT_KEYS.has(code)) {
      flags = down ? flags | SHIFT_KEYS.get(code) : flags & ~SHIFT_KEYS.get(code);
    } else if (LOCK_KEYS.has(code) && down) {
      flags ^= LOCK_KEYS.get(code);
    }
    mem.w8(1047, flags & 255);
  }
  register_module("interrupts", interrupts_exports);

  // ../../work/legacy/engine/program_data.js
  var program_data_exports = {};
  __export(program_data_exports, {
    COMPASS_X: () => COMPASS_X,
    DEVICE_SENT: () => DEVICE_SENT,
    DISPLAY_CODES: () => DISPLAY_CODES,
    EGA_MONITORS: () => EGA_MONITORS,
    ERROR_MESSAGES: () => ERROR_MESSAGES,
    ERROR_TABLE: () => ERROR_TABLE,
    KEY_TABLE: () => KEY_TABLE2,
    PIT_HZ: () => PIT_HZ,
    SPEAKER_PATTERNS: () => SPEAKER_PATTERNS2,
    START_PALETTE: () => START_PALETTE,
    STRINGS: () => STRINGS,
    bit_reverse: () => bit_reverse,
    cga_fill_bytes: () => cga_fill_bytes,
    cga_reverse: () => cga_reverse,
    device_divisors: () => device_divisors,
    directions: () => directions,
    edge_masks: () => edge_masks,
    fibonacci_deltas: () => fibonacci_deltas,
    install: () => install,
    powers_of_ten: () => powers_of_ten,
    tables: () => tables
  });
  var PIT_HZ = 1193182;
  function words(list) {
    const out = new Uint8Array(2 * list.length);
    list.forEach((v, k) => {
      out[2 * k] = v & 255;
      out[2 * k + 1] = v >> 8 & 255;
    });
    return out;
  }
  function text(s) {
    return Uint8Array.from(s, (c) => c.charCodeAt(0));
  }
  function powers_of_ten() {
    const list = [];
    for (let k = 4; k >= 0; k--) list.push(10 ** k);
    return words(list);
  }
  function fibonacci_deltas() {
    const fib = [1, 2];
    while (fib.length < 8) fib.push(fib[fib.length - 1] + fib[fib.length - 2]);
    return Uint8Array.from([...fib.slice().reverse().map((f) => -f & 255), ...fib]);
  }
  var COMPASS_X = [1, 1, 0, -1, -1, -1, 0, 1];
  function directions() {
    const compass = [];
    for (let k = 0; k < 8; k++) compass.push([COMPASS_X[k], COMPASS_X[(k + 6) % 8]]);
    const entries = compass.map(([x, y]) => [x, y, 0]);
    for (const z of [1, -1]) {
      for (const [x, y] of compass) entries.push([x, y, z]);
      entries.push([0, 0, z]);
    }
    return Uint8Array.from([entries.length - 1, ...entries.flat().map((v) => v & 255)]);
  }
  function edge_masks() {
    const out = [];
    for (let n = 1; n <= 16; n++) {
      for (let k = 0; k < 8; k++) {
        const m = n + k <= 16 ? n : n - 8;
        const v = (65535 << 16 - m & 65535) >> k;
        out.push(v >> 8, v & 255);
      }
    }
    return Uint8Array.from(out);
  }
  function bit_reverse() {
    const out = new Uint8Array(256);
    for (let b = 0; b < 256; b++) {
      let r = 0;
      for (let k = 0; k < 8; k++) if (b & 1 << k) r |= 128 >> k;
      out[b] = r;
    }
    return out;
  }
  function cga_reverse() {
    const out = new Uint8Array(256);
    for (let b = 0; b < 256; b++) out[b] = (b & 3) << 6 | (b >> 2 & 3) << 4 | (b >> 4 & 3) << 2 | b >> 6;
    return out;
  }
  function cga_fill_bytes() {
    return Uint8Array.from([0, 1, 2, 3].map((c) => 85 * c));
  }
  function device_divisors() {
    const list = [];
    for (let r = 0; r < 21; r++) list.push(Math.floor(PIT_HZ / (1e3 * Math.max(r, 1))));
    return words(list);
  }
  var KEY_TABLE2 = Uint8Array.from([
    27,
    38,
    130,
    34,
    39,
    40,
    96,
    138,
    33,
    135,
    133,
    41,
    45,
    8,
    9,
    113,
    119,
    101,
    114,
    116,
    121,
    117,
    105,
    111,
    112,
    94,
    36,
    13,
    254,
    97,
    115,
    100,
    102,
    103,
    104,
    106,
    107,
    108,
    59,
    151,
    230,
    254,
    60,
    122,
    120,
    99,
    118,
    98,
    110,
    109,
    59,
    46,
    47,
    254,
    42,
    254,
    32,
    254,
    187,
    188,
    189,
    190,
    191,
    192,
    193,
    194,
    195,
    196,
    255,
    255,
    55,
    56,
    57,
    45,
    52,
    53,
    54,
    43,
    49,
    50,
    51,
    48,
    46,
    255,
    255,
    255,
    255,
    255,
    255,
    255,
    255,
    255,
    255,
    255,
    255,
    255,
    255,
    255,
    255,
    255,
    255,
    255,
    255,
    255,
    255,
    255,
    255,
    255,
    255,
    255,
    255,
    255,
    255,
    255,
    255,
    255,
    255,
    255,
    255,
    255,
    255,
    255,
    255,
    255,
    255,
    255,
    255
  ]);
  var SPEAKER_PATTERNS2 = Uint8Array.from([
    1,
    1,
    17,
    17,
    17,
    26,
    26,
    26,
    170,
    170,
    171,
    171,
    187,
    187,
    191,
    191,
    191,
    255,
    255,
    255
  ]);
  var START_PALETTE = Uint8Array.from([
    0,
    0,
    0,
    3,
    0,
    48,
    0,
    51,
    3,
    0,
    3,
    3,
    4,
    32,
    3,
    51,
    1,
    17,
    0,
    7,
    0,
    112,
    0,
    119,
    7,
    0,
    0,
    0,
    7,
    112,
    7,
    119
  ]);
  var DISPLAY_CODES = Uint8Array.from([
    0,
    0,
    1,
    1,
    2,
    2,
    0,
    0,
    3,
    3,
    3,
    1,
    0,
    0,
    5,
    4,
    5,
    5,
    0,
    0,
    4,
    3,
    4,
    4,
    4,
    5
  ]);
  var EGA_MONITORS = Uint8Array.from([2, 3, 1, 2, 3, 1]);
  var DEVICE_SENT = Uint8Array.from([255, 255, 255, 255]);
  var STRINGS = [
    [1545, text("\\")],
    // path separator (0x7270, change_level 0x63ee)
    [25666, text("main.io\0")],
    // level file of statement 0x45 class 0 (0x63ee)
    [26090, text("MAIN.IO\0")],
    // first class, loaded by the start-up (0x63d3)
    [29162, text("blancpc.io\0")],
    // noise sample (0x71f5)
    [30187, text("NOT ENOUGH MEMORY [A]bort [C]ontinue    $")],
    // low-memory prompt (0x75bf)
    [34300, text("Erreur\0")],
    // fatal error 0x85c2: "Erreur", the code,
    [34307, text(" :\0")]
    // " :" and the message of the table below
  ];
  var ERROR_TABLE = 34755;
  var ERROR_MESSAGES = [
    [34310, "..."],
    [34314, "open"],
    [34482, "Erreur fatale, formattage imprimante en cours"],
    [34528, "Erreur  fatale,microprocesseur fondu"],
    [34668, "Erreur fatale, l'ecran va exploser"],
    [34359, "trop d'entites vivantes"],
    [34383, "programme main attendu"],
    [34406, "write"],
    [34412, "create"],
    [34419, "del"],
    [34423, "trop de sprites"],
    [34439, "debordement programmes"],
    [34462, "debordement entites"],
    [34754, ""]
  ];
  function tables() {
    const out = [
      [7172, powers_of_ten(), "powers of ten"],
      [22010, directions(), "built-in directions"],
      [32224, fibonacci_deltas(), "sound delta steps"],
      [37044, edge_masks(), "EGA edge masks"],
      [37300, bit_reverse(), "bit reversal"],
      [49248, cga_reverse(), "CGA pixel reversal"],
      [49504, cga_fill_bytes(), "CGA fill bytes"],
      [36416, device_divisors(), "sound-device timer divisors"],
      [1931, KEY_TABLE2, "key translation"],
      [35550, SPEAKER_PATTERNS2, "speaker rate patterns"],
      [38036, START_PALETTE, "start-up palette"],
      [37632, DISPLAY_CODES, "display combination codes"],
      [37658, EGA_MONITORS, "EGA monitor codes"],
      [36212, DEVICE_SENT, "sound-device output state"],
      [ERROR_TABLE, words(ERROR_MESSAGES.map(([a]) => a)), "fatal error messages"]
    ];
    for (const [a, s] of STRINGS) out.push([a, s, "string"]);
    for (const [a, s] of ERROR_MESSAGES) if (s.length) out.push([a, text(s + "\0"), "fatal error message"]);
    return out.sort((x, y) => x[0] - y[0]);
  }
  function install(m) {
    for (const [off, data] of tables()) m.set(data, CS + off);
  }
  register_module("program_data", program_data_exports);

  // ../../work/legacy/engine/boot.js
  var boot_exports = {};
  __export(boot_exports, {
    ADAPTER_PORTS: () => ADAPTER_PORTS,
    CODE_SEG: () => CODE_SEG3,
    ENGINE_END: () => ENGINE_END,
    IRET_STUB: () => IRET_STUB,
    Image: () => Image,
    MEMSZ: () => MEMSZ,
    MENU_NAMES: () => MENU_NAMES,
    Machine: () => Machine,
    PSP_SEG: () => PSP_SEG,
    SCAN_F1: () => SCAN_F1,
    SCAN_F10: () => SCAN_F10,
    SCAN_F2: () => SCAN_F2,
    SPEED_LOOP: () => SPEED_LOOP,
    START_TICKS: () => START_TICKS,
    _cp437: () => _cp437,
    boot: () => boot,
    boot_vm: () => boot_vm,
    clear_cga_buffer: () => clear_cga_buffer,
    clear_ega_page: () => clear_ega_page,
    command_options: () => command_options,
    country_check: () => country_check,
    current_directory: () => current_directory,
    data_start: () => data_start,
    detect_adapter: () => detect_adapter,
    display_choice: () => display_choice,
    display_setup: () => display_setup,
    engine_start: () => engine_start,
    exit_program: () => exit_program,
    hardware_setup: () => hardware_setup,
    hercules_setup: () => hercules_setup,
    init_channel: () => init_channel,
    init_channels: () => init_channels,
    joystick_setup: () => joystick_setup,
    load_environment: () => load_environment,
    load_main: () => load_main,
    load_noise: () => load_noise,
    low_memory_prompt: () => low_memory_prompt,
    machine_for: () => machine_for,
    menu_key: () => menu_key,
    mouse_setup: () => mouse_setup,
    s8: () => s83,
    sound_setup: () => sound_setup,
    start_vm: () => start_vm,
    swap_vector: () => swap_vector,
    timer_interrupt: () => timer_interrupt,
    timer_setup: () => timer_setup,
    u16: () => u1610
  });
  var MEMSZ = 2097152;
  var PSP_SEG = 4080;
  var CODE_SEG3 = CS >> 4;
  var IRET_STUB = 2032;
  var ENGINE_END = 53845;
  var SPEED_LOOP = 32767;
  var SCAN_F1 = 59;
  var SCAN_F2 = 60;
  var SCAN_F10 = 68;
  function u1610(v) {
    return v & 65535;
  }
  function s83(v) {
    v &= 255;
    return v >= 128 ? v - 256 : v;
  }
  var CP437_HIGH = "\xC7\xFC\xE9\xE2\xE4\xE0\xE5\xE7\xEA\xEB\xE8\xEF\xEE\xEC\xC4\xC5\xC9\xE6\xC6\xF4\xF6\xF2\xFB\xF9\xFF\xD6\xDC\xA2\xA3\xA5\u20A7\u0192\xE1\xED\xF3\xFA\xF1\xD1\xAA\xBA\xBF\u2310\xAC\xBD\xBC\xA1\xAB\xBB\u2591\u2592\u2593\u2502\u2524\u2561\u2562\u2556\u2555\u2563\u2551\u2557\u255D\u255C\u255B\u2510\u2514\u2534\u252C\u251C\u2500\u253C\u255E\u255F\u255A\u2554\u2569\u2566\u2560\u2550\u256C\u2567\u2568\u2564\u2565\u2559\u2558\u2552\u2553\u256B\u256A\u2518\u250C\u2588\u2584\u258C\u2590\u2580\u03B1\xDF\u0393\u03C0\u03A3\u03C3\xB5\u03C4\u03A6\u0398\u03A9\u03B4\u221E\u03C6\u03B5\u2229\u2261\xB1\u2265\u2264\u2320\u2321\xF7\u2248\xB0\u2219\xB7\u221A\u207F\xB2\u25A0\xA0";
  function _cp437(bytes) {
    let s = "";
    for (let k = 0; k < bytes.length; k++) {
      const b = bytes[k];
      s += b < 128 ? String.fromCharCode(b) : CP437_HIGH[b - 128];
    }
    return s;
  }
  function _bytes(v) {
    if (typeof v === "string") throw new EngineTypeError("machine byte fields take byte values, not a string");
    return Uint8Array.from(v);
  }
  function _hex_alt(v) {
    return v < 0 ? "-0x" + (-v).toString(16) : "0x" + v.toString(16);
  }
  var Machine = class {
    constructor(settings = {}) {
      this.adapter = "ega";
      this.ega_switches = 0;
      this.ega_memory = 3;
      this.bios_video_mode = 0;
      this.memory_kb = 640;
      this.drive = 2;
      this.country = null;
      this.country_info = new Uint8Array(0);
      this.command_line = new Uint8Array(0);
      this.mouse = false;
      this.joystick = null;
      this.sound_device = false;
      this.pit_count = 0;
      this.speed_count = 21388;
      this.ticks = 35;
      this.clock = 152;
      this.old_vector = [0, IRET_STUB];
      this.low_memory_key = 46;
      for (const [k, v] of Object.entries(settings)) {
        if (!(k in this)) throw new EngineTypeError(`unknown machine setting ${k}`);
        this[k] = v;
      }
      this.log = [];
    }
    note(service, detail = "") {
      this.log.push([service, detail]);
    }
  };
  var START_TICKS = /* @__PURE__ */ new Map([[2, 34]]);
  function machine_for(display2) {
    if (display2 === 5) return new Machine({ adapter: "vga" });
    if (display2 === 128) return new Machine({ adapter: "hercules", bios_video_mode: 7 });
    return new Machine({ ticks: START_TICKS.get(display2) ?? 35 });
  }
  var Image = class {
    constructor(size = MEMSZ) {
      this.m = new Uint8Array(size);
      this._mem = Memory.wrap(this.m);
    }
    r8(seg, off) {
      return this._mem.r8(seg * 16 + u1610(off));
    }
    w8(seg, off, v) {
      this._mem.w8(seg * 16 + u1610(off), v & 255);
    }
    r16(seg, off) {
      return this.r8(seg, off) | this.r8(seg, off + 1) << 8;
    }
    w16(seg, off, v) {
      this.w8(seg, off, v);
      this.w8(seg, off + 1, v >> 8);
    }
    vector(n) {
      return [this.r16(0, 4 * n + 2), this.r16(0, 4 * n)];
    }
    set_vector(n, seg, off) {
      this.w16(0, 4 * n, off);
      this.w16(0, 4 * n + 2, seg);
    }
  };
  function load_environment(img, machine) {
    DOS.cwd = [];
    const [seg, off] = machine.old_vector;
    for (let n = 0; n < 256; n++) img.set_vector(n, seg, off);
    img.w8(seg, off, 207);
    img.w8(64, 73, machine.bios_video_mode);
    img.w16(64, 108, machine.clock & 65535);
    img.w16(64, 110, Math.floor(machine.clock / 65536));
    img.w8(PSP_SEG, 0, 205);
    img.w8(PSP_SEG, 1, 32);
    const tail = _bytes(machine.command_line).slice(0, 126);
    img.w8(PSP_SEG, 128, tail.length);
    [...tail, 13].forEach((b, k) => img.w8(PSP_SEG, 129 + k, b));
  }
  function start_vm(img, machine) {
    const vm = new VM(memory_of(img.m), 0);
    vm.pit_count = machine.pit_count;
    return vm;
  }
  function timer_interrupt(vm) {
    if (dispatch_timer(vm)) bios_timer(vm);
  }
  function swap_vector(vm, n, save, handler) {
    const seg = vm.mem.r16(4 * n + 2), off = vm.mem.r16(4 * n);
    vm.sg16(save, off);
    vm.sg16(save + 2, seg);
    vm.mem.w16(4 * n, handler);
    vm.mem.w16(4 * n + 2, CODE_SEG3);
  }
  function exit_program(vm, why) {
    throw new ProgramExit(why);
  }
  function command_options(vm, machine) {
    const n = s83(vm.mem.r8(PSP_SEG * 16 + 128));
    const letters = [];
    for (let k = 0; k < 3; k++) if (n >= k + 2) letters.push(vm.mem.r8(PSP_SEG * 16 + 130 + k));
    for (const [flag, letter] of [[1307, 115], [1306, 106], [1308, 109]]) {
      if (letters.includes(letter) || letters.includes(letter - 32)) vm.sg8(flag, 1);
    }
  }
  function current_directory(vm, machine) {
    const text2 = DOS.cwd.join("\\").toUpperCase();
    const path = [];
    for (let k = 0; k < text2.length; k++) {
      const c = text2.charCodeAt(k);
      if (c > 255) throw new ValueError(`character 0x${hex(c)} at position ${k} of the current directory has no single-byte code`);
      path.push(c);
    }
    path.push(0);
    path.forEach((b, k) => vm.sg8(1548 + k, b));
  }
  function load_noise(vm, machine) {
    const name = CS + 29162;
    open_file_routine(vm, name, 2, 0);
    const seg = vm.g16(1412), off = vm.g16(1410);
    const [ok, n] = dos_read(vm, vm.g16(1077), seg * 16 + off, 2500);
    if (!ok) fatal_error(vm, 13);
    close_file(vm);
    machine.note("file", `${latin1(cstring(vm, name))}: ${n} bytes at ${hex(seg, 4)}:${hex(off, 4)}`);
    vm.sg16(1414, off + 54);
    vm.sg16(1418, off + 54);
    vm.sg16(1416, seg);
    vm.sg16(1420, seg + 160);
    const src = seg * 16;
    const dst = (seg + 160) * 16;
    let si = u1610(off + 54), di = si;
    const m = vm.mem;
    for (let k = 0; k < 116; k++) {
      m.w8(dst + di, m.r8(src + si));
      si = u1610(si + 1);
      di = u1610(di + 1);
    }
    for (let k = 0; k < 2444; k++) {
      let b = m.r8(src + si);
      if (b) b = (s83(b - 32) >> 2) + 32 & 255;
      m.w8(dst + di, b);
      si = u1610(si + 1);
      di = u1610(di + 1);
    }
  }
  function country_check(vm, machine) {
    _bytes(machine.country_info).forEach((b, k) => vm.sg8(28865 + k, b));
    const al = machine.country != null ? machine.country : 0;
    machine.note("INT 21h AH=38h", `AL = 0x${hex(al, 2)}`);
    if (al === 33 || al === 32) vm.sg8(1332, 0);
    else if (al === 49 || al === 41 || al === 43) vm.sg8(1332, 2);
    else vm.sg8(1332, 1);
    if (vm.g8(1332) !== 1) exit_program(vm, "country check 0x7617");
  }
  function low_memory_prompt(vm, machine) {
    const text2 = vm.mem.m.slice(CS + 30187, CS + 30464);
    const end = text2.indexOf(36);
    machine.note("INT 21h AH=09h", _cp437(end < 0 ? text2 : text2.subarray(0, end)));
    key_event(vm.mem, machine.low_memory_key, true);
    const key2 = vm.g8(1673);
    key_event(vm.mem, machine.low_memory_key, false);
    if (key2 === 97 || key2 === 65) exit_program(vm, "not enough memory");
    if (!(key2 === 99 || key2 === 67)) throw new EngineHang("the memory prompt waits for 'a' or 'c'");
  }
  var ADAPTER_PORTS = /* @__PURE__ */ new Map([["cga", 514], ["mda", 257], ["hercules", 32769], ["none", 0]]);
  function detect_adapter(vm, machine) {
    vm.sg16(37002, 0);
    let ax;
    if (machine.adapter === "vga") ax = vm.g16(37632 + 2 * 8);
    else if (machine.adapter === "ega") ax = 3 | vm.g8(37658 + ((machine.ega_switches & 255) >> 1)) << 8;
    else if (ADAPTER_PORTS.has(machine.adapter)) ax = ADAPTER_PORTS.get(machine.adapter);
    else throw new NotImplementedError(`adapter ${machine.adapter}`);
    vm.sg16(37002, ax);
    machine.note("display detection", `${machine.adapter}: AX = 0x${hex(ax, 4)}`);
    return ax & 255;
  }
  var MENU_NAMES = /* @__PURE__ */ new Map([[16, 53], [17, 64], [3, 77]]);
  function display_choice(vm, machine, display2) {
    if (display2 === 2) {
      vm.sg16(36, 2);
    } else if (vm.g16(36) === 5 && display2 === 3) {
      vm.sg16(36, 3);
    } else if (display2 !== vm.g16(36)) {
      throw new ValueError(`display type ${_hex_alt(display2)} cannot be chosen in the menu of type ` + _hex_alt(vm.g16(36)));
    }
    machine.note("display menu", `not shown: display type ${_hex_alt(vm.g16(36))} chosen`);
  }
  function display_setup(vm, machine, display2) {
    const kind = detect_adapter(vm, machine);
    vm.sg16(36, kind);
    if (!(kind === 2 || kind === 128)) {
      let name = MENU_NAMES.get(kind) ?? null;
      if (name === null && (kind === 4 || kind === 5)) {
        name = 82;
        vm.sg16(36, 5);
      }
      if (name !== null) {
        display_choice(vm, machine, display2);
      } else {
        vm.sg16(36, 2);
      }
    }
    vm.sg8(1058, 0);
    vm.sg8(1059, 0);
    if (vm.mem.r8(1097) === 7) {
      hercules_setup(vm, machine);
      vm.sg16(36, 128);
      return;
    }
    if (vm.g16(36) === 2) {
      machine.note("INT 10h AX=0004h", "CGA 320x200, 4 colours");
      vm.sg16(36, 2);
      return;
    }
    vm.sg8(1058, 1);
    if (vm.g16(36) === 4 || vm.g16(36) === 5) {
      vm.sg8(1059, 1);
      vm.sg16(36, 5);
    }
    vm.sg8(1055, machine.ega_memory);
    machine.note("INT 10h AX=000Dh", "EGA 320x200, 16 colours; palette " + (vm.g8(1059) === 1 ? "DAC 0x9592" : "attribute registers 0x94b4") + " from cs:0x9494");
  }
  function hercules_setup(vm, machine) {
    vm.mem.w8(1097, 4);
    vm.mem.w8(1040, vm.mem.r8(1040) & 239);
    let di = 0;
    for (let k = 0; k < 65534; k++) {
      vm.mem.w16(720896 + di, 0);
      di = u1610(di + 2);
    }
    vm.sg8(1308, 1);
    machine.note("Hercules", "graphics mode registers");
  }
  function init_channel(vm, di) {
    vm.sg8(di, 0);
    vm.sg8(di + 2, 0);
    vm.sg8(di + 1, 0);
    vm.sg16(di + 6, 0);
    vm.sg8(di + 10, 0);
  }
  function init_channels(vm) {
    for (const di of [2303, 2317, 2331]) init_channel(vm, di);
  }
  function sound_setup(vm, machine) {
    swap_vector(vm, 15, 34824, 35349);
    init_channels(vm);
    vm.sg16(34810, TIMER_HANDLER);
    vm.sg16(34812, CODE_SEG3);
    vm.sg16(34814, 23850);
    vm.sg8(34784, 0);
    if (machine.sound_device) {
      vm.sg8(34784, 1);
      vm.sg16(1302, vm.g16(1302) | 32);
    }
  }
  function timer_setup(vm, machine) {
    swap_vector(vm, 8, 1321, CALIBRATION_HANDLER);
    vm.sg16(1319, 0);
    let counted = false;
    for (let k = 0; k < 65536; k++) {
      timer_interrupt(vm);
      if (vm.g16(1319)) {
        counted = true;
        break;
      }
    }
    if (!counted) throw new EngineHang("the timer count reads 0 every time");
    vm.sg8(1296, 1);
    vm.sg8(1297, 1);
    const q = Math.floor(vm.g16(1319) / 23850);
    if (q) {
      vm.sg8(1297, q);
      vm.sg8(1296, q);
    }
    machine.note("timer", "channel 0 divisor 0x5d2a (50 Hz)");
    vm.sg8(1300, 16);
    vm.sg8(1301, 16);
    vm.mem.w16(32, TIMER_HANDLER);
    vm.mem.w16(34, CODE_SEG3);
    vm.sg8(1299, 0);
    const count = Math.min(machine.speed_count, SPEED_LOOP);
    while (vm.g8(1299) !== 2) timer_interrupt(vm);
    vm.sg16(1304, floordiv(count, 40));
  }
  function joystick_setup(vm, machine) {
    vm.sg8(23406, 0);
    vm.sg8(23407, 0);
    const [a1, a2, a3, a4] = machine.joystick && machine.joystick.length ? machine.joystick : [null, null, null, null];
    if (a1 != null) {
      vm.sg16(23402, a1);
      if (a2 != null) {
        vm.sg16(23404, a2);
        vm.sg8(23406, 1);
        vm.sg16(1302, vm.g16(1302) | 1);
      }
    }
    if (a3 != null && a4 != null) {
      vm.sg8(23407, 1);
      vm.sg16(1302, vm.g16(1302) | 2);
    }
  }
  function mouse_setup(vm, machine) {
    if (vm.g8(1308) === 0) {
      vm.sg8(1308, 1);
      machine.note("INT 33h AX=0000h", machine.mouse ? "driver present" : "no driver");
      if (machine.mouse) {
        vm.mouse = new Mouse();
        if (vm.g8(1058) === 1) mouse_set_position(vm, 160, 100);
        vm.sg8(1308, 0);
        vm.sg16(1302, vm.g16(1302) | 4);
      }
    }
    vm.sg8(1132, 255);
  }
  function clear_cga_buffer(vm) {
    const x0 = vm.g16(1175), y0 = vm.g16(1177), y1 = vm.g16(1181), words2 = vm.g16(1183);
    let di = u1610(80 * (s16(y0) >> 1 & 65535) + (x0 >> 2));
    if (y0 & 1) di ^= 8192;
    const seg = vm.g16(1023);
    let rows = u1610(y1 - y0 + 1);
    const step = u1610(80 - 2 * words2);
    for (; ; ) {
      for (let k = 0; k < words2; k++) {
        vm.mem.w16(seg * 16 + di, 0);
        di = u1610(di + 2);
      }
      rows = u1610(rows - 1);
      if (rows === 0) return;
      di = u1610(di + step) ^ 8192;
      if (di & 8192) di = u1610(di - 80);
    }
  }
  function clear_ega_page(vm, machine) {
    vm.sg16(1027, 8192);
    const x0 = vm.g16(1175), y0 = vm.g16(1177);
    let di = u1610(u1610(u1610(u1610(y0 * 5) << 6) + x0) >> 3);
    di = u1610(di + vm.g16(1027));
    let width = u1610(vm.g16(1179) - x0);
    if (width === 0) return;
    width >>= 3;
    const skip = u1610(39 - width);
    let rows = u1610(vm.g16(1181) - y0 + 1);
    width += 1;
    machine.note("EGA", "write mode 2, colour 0");
    for (; ; ) {
      for (let k = 0; k < width; k++) {
        vm.mem.w8(655360 + di, 0);
        di = u1610(di + 1);
      }
      di = u1610(di + skip);
      rows = u1610(rows - 1);
      if (rows === 0) return;
    }
  }
  function hardware_setup(vm, machine, display2) {
    command_options(vm, machine);
    swap_vector(vm, 36, 1325, 30599);
    swap_vector(vm, 0, 1005, 30513);
    vm.sg16(925, 1);
    const drive2 = machine.drive & 255;
    vm.sg8(1331, drive2 === 2 ? 0 : drive2);
    current_directory(vm, machine);
    vm.sg8(1547, vm.g8(1545));
    machine.note("INT 13h AH=00h", "disk reset (twice)");
    const paras = (ENGINE_END >> 4) + 1;
    vm.sg16(1412, CODE_SEG3 + paras);
    vm.sg16(1410, 0);
    load_noise(vm, machine);
    vm.sg16(1029, u1610((paras << 4) + 5248));
    vm.sg16(1031, CODE_SEG3);
    const top = u1610(u1610(u1610(machine.memory_kb << 6) - 1) - (32e3 >> 4));
    vm.sg16(2299, 0);
    vm.sg16(2301, top);
    vm.sg16(1185, 0);
    vm.sg16(1187, top);
    vm.sg16(1021, 0);
    vm.sg16(1023, top);
    vm.sg16(985, 0);
    vm.sg16(987, top);
    vm.sg16(1035, top);
    vm.sg16(1033, 0);
    vm.sg16(1017, 0);
    vm.sg16(1019, 47104);
    for (const [off, v] of [[1651, 0], [1653, 0], [1655, 319], [1657, 199], [1659, 80]]) vm.sg16(off, v);
    swap_vector(vm, 9, 1669, KEYBOARD_HANDLER);
    country_check(vm, machine);
    if (u1610(vm.g16(1035) - vm.g16(1031)) <= 22400) low_memory_prompt(vm, machine);
    display_setup(vm, machine, display2);
    sound_setup(vm, machine);
    timer_setup(vm, machine);
    joystick_setup(vm, machine);
    mouse_setup(vm, machine);
    for (const [off, v] of [[1175, 0], [1177, 0], [1179, 319], [1181, 199], [1183, 80]]) vm.sg16(off, v);
    if (vm.g8(1058) === 0) {
      clear_cga_buffer(vm);
      return;
    }
    clear_ega_page(vm, machine);
    vm.sg16(1023, 8192);
    vm.sg16(1021, 0);
    vm.sg16(1019, 0);
    vm.sg16(1017, 0);
    vm.sg16(1623, vm.g8(1055) ? 16384 : 0);
    vm.sg16(1621, 0);
    vm.sg16(1659, 160);
  }
  function load_main(vm, machine) {
    vm.sg16(899, 0);
    vm.sg16(897, 0);
    const name = latin1(cstring(vm, CS + 26090));
    load_class(vm, name);
    machine.note("file", `${name}: level loaded, object heap at segment ${hex(vm.es, 4)}`);
  }
  function engine_start(vm, machine, display2) {
    vm.sg16(991, 1024 - 9 * 2);
    hardware_setup(vm, machine, display2);
    init_channels(vm);
    load_main(vm, machine);
    for (let k = 0; k < Math.max(0, machine.ticks - 2); k++) timer_interrupt(vm);
    [1235, 1237, 1239].forEach((g, k) => vm.sg16(g, STRING_BUFFERS[k]));
    vm.sg16(897, 0);
    [vm.ds, vm.si, vm.bx, vm.bp] = [CODE_SEG3, vm.g16(1097), 0, 0];
  }
  function menu_key(display2, machine) {
    if (!(machine.adapter === "ega" || machine.adapter === "vga")) return null;
    if (display2 === 2) return SCAN_F1;
    if (display2 === 3) return machine.adapter === "vga" ? SCAN_F10 : SCAN_F2;
    if (display2 === 5 && machine.adapter === "vga") return SCAN_F2;
    throw new ValueError(`display type ${display2} cannot be chosen on adapter ${machine.adapter}`);
  }
  function boot_vm(display2 = 3, machine = null) {
    machine = machine || machine_for(display2);
    menu_key(display2, machine);
    return data_start(display2, machine);
  }
  function data_start(display2, machine) {
    const img = new Image();
    load_environment(img, machine);
    install(img.m);
    machine.note("program", "engine tables from program_data, no METAL.EXE");
    const vm = start_vm(img, machine);
    vm.machine = machine;
    vm.player_template = false;
    engine_start(vm, machine, display2);
    const got = vm.g16(36);
    if (got !== display2) {
      throw new ValueError(`display type ${_hex_alt(got)} on this machine, not ${_hex_alt(display2)}`);
    }
    return vm;
  }
  function boot(display2 = 3, machine = null) {
    return boot_vm(display2, machine).mem.m;
  }
  register_module("boot", boot_exports);

  // ../../work/legacy/engine/game.js
  var game_exports = {};
  __export(game_exports, {
    Game: () => Game,
    TICK_SECONDS: () => TICK_SECONDS,
    parse_keys: () => parse_keys
  });
  var TICK_SECONDS = 0.02;
  var Game = class _Game {
    constructor(display2 = 3, machine = null) {
      this._init(require_module("boot").boot_vm(display2, machine));
    }
    /** A Game around an existing VM: everything the constructor does after boot_vm. */
    static from_vm(vm) {
      const g = Object.create(_Game.prototype);
      g._init(vm);
      return g;
    }
    _init(vm) {
      this.vm = vm;
      this.vm.key_source = () => this._typed_key();
      this.vm.shift_flags = this.vm.mem.r8(1047);
      this.typed = [];
      this.frame = 0;
      this.ticks = 0;
      this.observer = null;
    }
    // ----------------------------------------------------------------------------- input
    /** A key press or release: the byte from the keyboard controller goes to the game's keyboard
     * interrupt 0x78b6, then to the BIOS keyboard handler it chains to (the shift-state byte
     * 0040:0017). */
    key(scancode, down = true) {
      if (key_event(this.vm, scancode, down)) {
        bios_keyboard(this.vm, scancode, down);
      }
      this.vm.shift_flags = this.vm.mem.r8(1047);
    }
    /** Keys for the statements that read a line of text (0xb0, 0xb1); Enter ends a line. */
    type_text(text2) {
      for (const c of text2.replace(/\n/g, "\r")) this.typed.push(c.charCodeAt(0));
    }
    /** The default vm.key_source: the next key given to type_text; without one the run ends
     * (ProgramExit). */
    _typed_key() {
      if (!this.typed.length) {
        throw new ProgramExit("a text-input statement is waiting for keys (Game.type_text)");
      }
      return this.typed.shift();
    }
    // ----------------------------------------------------------------------------- time
    /** One 50 Hz timer tick: the game's handler 0x70e1, or while a sample plays on the PC speaker
     * the copied player's interrupts up to the one that chains to 0x70e1. A handler that passes
     * the interrupt on runs the BIOS tick count too.
     *
     * An observer (this.observer) sees every interrupt: observer.interrupt(vm) before the handler
     * runs and observer.interrupt_done(vm, result) after it, with result 'tick' or 'tick+bios'
     * (0x70e1 ran, directly or chained from the player, and did not or did pass the interrupt
     * on), 'play' (a player interrupt that did not chain) or 'stopped' (the sample ended). */
    tick() {
      const vm = this.vm;
      const observer = this.observer;
      this.ticks += 1;
      for (; ; ) {
        const [seg, off] = timer_vector(vm.mem);
        if (observer) observer.interrupt(vm);
        let result;
        if (seg === CODE_SEG2 && off === TIMER_HANDLER) {
          result = timer_tick(vm) ? "tick+bios" : "tick";
        } else {
          result = sample_tick(vm);
        }
        if (result === "tick+bios") bios_timer(vm);
        if (observer) observer.interrupt_done(vm, result);
        if (result !== "play") return;
      }
    }
    // ----------------------------------------------------------------------------- frames
    /** One frame: a script pass, the frame-rate wait, the frame end. Returns the ticks the frame
     * took. */
    step() {
      const vm = this.vm;
      script_pass(vm);
      let ticks = 0;
      while (ticks === 0 || vm.g8(1299) < vm.g8(1298)) {
        this.tick();
        ticks += 1;
      }
      frame_end(vm);
      this.frame += 1;
      return ticks;
    }
    /** The displayed picture: [colour indices (200 rows of 320 pixels), palette (16 RGB colours
     * in 48 bytes; on CGA the four colours of CGA palette 1)]. */
    screen() {
      const vm = this.vm;
      if (vm.g8(1058) === 0) return [cga_page(vm.mem), cga_rgb(1)];
      let dac = vm.dac ?? null;
      if (dac === null) {
        const a = CS + EGA_PALETTE_TABLE;
        dac = vm.mem.m.slice(a, a + 32);
      }
      return [vm.video.page(PAGE_DISPLAY).slice(), palette2(vm.mem, dac)];
    }
    /** Sound events since the last call (tones, samples, music), as ops_io records them. */
    sounds() {
      const log = this.vm.sound_log ?? [];
      this.vm.sound_log = [];
      return log;
    }
  };
  function parse_keys(text2) {
    const events = [];
    for (const item of (text2 || "").split(",").map((t) => t.trim()).filter((t) => t)) {
      const [at, sc, hold] = item.split(":").map((v) => Number(v.trim()));
      events.push([at, sc, true], [at + hold, sc, false]);
    }
    return events.sort((a, b) => a[0] - b[0] || a[1] - b[1] || Number(a[2]) - Number(b[2]));
  }
  register_module("game", game_exports);

  // ../../work/legacy/engine/audio.js
  var audio_exports = {};
  __export(audio_exports, {
    DIVISOR_CACHE: () => DIVISOR_CACHE,
    GAIN: () => GAIN,
    GAME_DIVISOR: () => GAME_DIVISOR,
    HIGHPASS_HZ: () => HIGHPASS_HZ,
    LEVEL: () => LEVEL,
    LOUDEST: () => LOUDEST,
    PIT_HZ: () => PIT_HZ2,
    PLAYER_BYTE: () => PLAYER_BYTE,
    PLAYER_PERIOD: () => PLAYER_PERIOD,
    SAMPLE_PLAYS: () => SAMPLE_PLAYS,
    SQUARE: () => SQUARE,
    Speaker: () => Speaker,
    SpeakerSound: () => SpeakerSound,
    TONE_BIAS: () => TONE_BIAS,
    TRAIN: () => TRAIN,
    integrate: () => integrate
  });
  var PIT_HZ2 = 1193182;
  var GAIN = 0.5;
  var HIGHPASS_HZ = 10;
  var GAME_DIVISOR = 23850;
  var TONE_BIAS = 100;
  var DIVISOR_CACHE = 35219;
  var LOUDEST = 1345;
  var SAMPLE_PLAYS = 1396;
  var PLAYER_BYTE = 2;
  var PLAYER_PERIOD = 100;
  var LEVEL = 0;
  var SQUARE = 1;
  var TRAIN = 2;
  var Speaker = class {
    constructor() {
      this.gate = false;
      this.data = false;
      this.mode = 3;
      this.lohi = true;
      this.high_next = false;
      this.low = 0;
      this.count = null;
      this.t_load = 0;
      this.t0 = 0;
      this.train = null;
      this.pieces = [];
    }
    /** Port 0x61 at time t: the gate (bit 0) and data (bit 1) bits. */
    port61(t, gate, data) {
      if (gate === this.gate && data === this.data) return;
      this.close(t);
      if (gate && !this.gate && this.mode === 3) this.t_load = t;
      this.gate = gate;
      this.data = data;
    }
    /** A control word for channel 2 (port 0x43): the mode, and whether the count is written as
     * two bytes (low, high) or one; no count is loaded until the next one is written. */
    control2(t, mode, lohi) {
      this.close(t);
      this.mode = mode;
      this.lohi = lohi;
      this.high_next = false;
      this.count = null;
    }
    /** A byte written to channel 2's count (port 0x42); the count is loaded with its last byte. */
    out42(t, value) {
      if (this.lohi && !this.high_next) {
        this.low = value;
        this.high_next = true;
        return;
      }
      this.close(t);
      this.high_next = false;
      this.count = this.lohi ? this.low | value << 8 : value;
      this.t_load = t;
    }
    /** The output byte of one sample player interrupt, written at time t, `period` clocks before
     * the next one. In the player's set-up (mode 0, one-byte count, gate and data on) it adds a
     * period to the current TRAIN, or starts a new one; otherwise it is an ordinary count write. */
    pulse(t, value, period) {
      if (this.mode !== 0 || this.lohi || !(this.gate && this.data)) {
        this.out42(t, value);
        return;
      }
      const low = value ? value + 1 : 65537;
      const level = 1 - Math.min(low, period) / period;
      let train = this.train;
      if (train === null || train[0] !== period || t !== this.t0 + train[1].length * period) {
        this.close(t);
        train = this.train = [period, []];
      }
      train[1].push(level);
      this.count = value;
      this.t_load = t;
    }
    /** 0x8bdf: gate and data on, channel 2 in mode 0 with a one-byte count. */
    sample_start(t) {
      this.port61(t, true, true);
      this.control2(t, 0, false);
    }
    /** 0x8af9: gate and data off. */
    sample_stop(t) {
      this.port61(t, false, false);
    }
    /** Turn the line up to time t into pieces: the pending TRAIN as far as its periods reach,
     * then the steady state of the channel and the port bits. */
    close(t) {
      let t0 = this.t0;
      if (this.train !== null) {
        const [period, levels] = this.train;
        this.train = null;
        const n = Math.min(levels.length, Math.ceil((t - t0) / period));
        const end = Math.min(t, t0 + n * period);
        if (n > 0 && end > t0) {
          this.pieces.push([t0, end, TRAIN, period, levels.slice(0, n)]);
          t0 = end;
        }
      }
      if (t > t0) this._state_pieces(t0, t);
      this.t0 = Math.max(this.t0, t);
    }
    /** The pieces from a to b while the ports do not change. */
    _state_pieces(a, b) {
      const add = (p) => this.pieces.push(p);
      if (!this.data) {
        add([a, b, LEVEL, 0, null]);
      } else if (this.mode === 3) {
        if (this.gate && this.count !== null) add([a, b, SQUARE, this.t_load, this.count || 65536]);
        else add([a, b, LEVEL, 1, null]);
      } else if (this.count === null) {
        add([a, b, LEVEL, 0, null]);
      } else {
        const end = this.t_load + (this.count || 65536) + 1;
        if (a < end) add([a, Math.min(b, end), LEVEL, 0, null]);
        if (b > end) add([Math.max(a, end), b, LEVEL, 1, null]);
      }
    }
    /** Close at time t and hand over the pieces collected so far. */
    take_pieces(t) {
      this.close(t);
      const pieces = this.pieces;
      this.pieces = [];
      return pieces;
    }
  };
  function mod(u, n) {
    return u - Math.floor(u / n) * n;
  }
  function integrate(pieces, t_start, queries) {
    const out = new Float64Array(queries.length);
    let acc = 0, lo = 0;
    for (const [p0, p1, kind, a, b] of pieces) {
      let hi = lo;
      while (hi < queries.length && queries[hi] <= p1) hi++;
      if (kind === LEVEL) {
        for (let i = lo; i < hi; i++) out[i] = acc + a * (queries[i] - p0);
        acc += a * (p1 - p0);
      } else if (kind === SQUARE) {
        const n = b, high = Math.floor((b + 1) / 2);
        const g = (u) => Math.floor(u / n) * high + Math.min(mod(u, n), high);
        const base = g(p0 - a);
        for (let i = lo; i < hi; i++) out[i] = acc + g(queries[i] - a) - base;
        acc += g(p1 - a) - base;
      } else {
        const levels = b;
        const cum = new Float64Array(levels.length + 1);
        let sum = 0;
        for (let k = 0; k < levels.length; k++) {
          sum += levels[k];
          cum[k + 1] = sum * a;
        }
        const g = (u) => {
          const i = Math.min(Math.floor(u / a), levels.length - 1);
          return cum[i] + levels[i] * (u - i * a);
        };
        for (let i = lo; i < hi; i++) out[i] = acc + g(queries[i] - p0);
        acc += g(p1 - p0);
      }
      lo = hi;
    }
    for (let i = lo; i < queries.length; i++) out[i] = acc;
    return out;
  }
  var SpeakerSound = class {
    constructor(rate = 44100, gain = GAIN) {
      this.speaker = new Speaker();
      this.rate = rate;
      this.gain = gain;
      this.now = 0;
      this.player = false;
      this.stepped = [];
      this.rendered = 0;
      this.t_rendered = 0;
      this.carry = 0;
      this.r = Math.exp(-2 * Math.PI * HIGHPASS_HZ / rate);
      this.hp_x = 0;
      this.hp_y = 0;
      this.chunks = [];
      this.noise_state = 65;
    }
    /** Before a timer interrupt: the tone channels the game's handler will step, and for a
     * sample player interrupt the output byte it writes. */
    interrupt(vm) {
      const m = vm.mem.m;
      const off = m[32] | m[33] << 8;
      const seg = m[34] | m[35] << 8;
      this.stepped = m[CS + SAMPLE_PLAYS] ? [] : CHANNELS2.filter(([di]) => m[CS + di] && !(m[CS + di] & 128)).map(([, n]) => n);
      if (seg === CODE_SEG2 && off === TIMER_HANDLER) {
        if (this.player) {
          this.speaker.sample_stop(this.now);
          this.player = false;
        }
        return;
      }
      const p = seg * 16 + off;
      if (!this.player) {
        this.speaker.sample_start(this.now);
        this.player = true;
      }
      const period = m[p + PLAYER_PERIOD] | m[p + PLAYER_PERIOD + 1] << 8;
      this.speaker.pulse(this.now, m[p + PLAYER_BYTE], period || 65536);
    }
    /** After the interrupt: the tone output (0x8950) of the loudest stepped channel, the end of a
     * sample, the time advanced by one timer period, and the sound rendered (except after a
     * player interrupt that did not reach the 50 Hz tick). */
    interrupt_done(vm, result) {
      const m = vm.mem.m;
      if ((result === "tick" || result === "tick+bios") && this.stepped.length && !m[CS + SAMPLE_PLAYS]) {
        const n = m[CS + LOUDEST];
        if (this.stepped.includes(n)) this.tone_output(m, CHANNELS2[n][0]);
      }
      if (result === "stopped") {
        this.speaker.sample_stop(this.now);
        this.player = false;
      }
      const off = m[32] | m[33] << 8;
      const seg = m[34] | m[35] << 8;
      if (seg === CODE_SEG2 && off === TIMER_HANDLER) {
        this.now += GAME_DIVISOR;
      } else {
        const p = seg * 16 + off;
        this.now += m[p + PLAYER_PERIOD] | m[p + PLAYER_PERIOD + 1] << 8 || 65536;
      }
      if (result !== "play") this.render(this.now);
    }
    /** Code 0x8950's PC-speaker path for the tone channel record at cs:di. */
    tone_output(m, di) {
      const sp = this.speaker, t = this.now;
      sp.port61(t, sp.gate, m[CS + di + 7] !== 0);
      sp.control2(t, 3, true);
      const pitch = m[CS + di + 10] | m[CS + di + 11] << 8;
      const divisor = pitch + TONE_BIAS & 65535;
      if (divisor !== (m[CS + DIVISOR_CACHE] | m[CS + DIVISOR_CACHE + 1] << 8)) {
        sp.out42(t, divisor & 255);
        sp.out42(t, divisor >> 8);
      }
      const mode = m[CS + di + 2];
      if (mode === 0) {
        sp.port61(t, false, sp.data);
      } else if (!sp.gate) {
        sp.port61(t, true, sp.data);
        if (mode & 2) this.noise_divisor(pitch);
      }
    }
    /** Code 0x89ed: the pitch / 16 + 1, doubled 1..8 times (the count from port 0x41 & 7, plus 1)
     * or until bit 15 is set, as a new divisor. The port read (a free-running timer count) is
     * modelled by a pseudo-random sequence. No statement selects this mode. */
    noise_divisor(pitch) {
      this.noise_state = this.noise_state * 1103515245 + 12345 >>> 0;
      const shifts = (this.noise_state >>> 16 & 7) + 1;
      let ax = (pitch >> 4) + 1;
      for (let k = 0; k < shifts; k++) {
        ax = ax << 1 & 65535;
        if (ax & 32768) break;
      }
      this.speaker.out42(this.now, ax & 255);
      this.speaker.out42(this.now, ax >> 8);
    }
    /** Render the output samples that end by time t_end. */
    render(t_end) {
      const pieces = this.speaker.take_pieces(t_end);
      const first = this.rendered;
      const last = Math.floor(t_end * this.rate / PIT_HZ2);
      const n = Math.max(0, last - first);
      const queries = new Float64Array(n + 1);
      const width = PIT_HZ2 / this.rate;
      for (let k = 0; k < n; k++) queries[k] = Math.min((first + 1 + k) * width, t_end);
      queries[n] = t_end;
      const f = integrate(pieces, this.t_rendered, queries);
      if (n > 0) {
        const x = new Float64Array(n);
        x[0] = (f[0] + this.carry) / width;
        for (let k = 1; k < n; k++) x[k] = (f[k] - f[k - 1]) / width;
        this.chunks.push(this._pcm(x));
        this.carry = f[n] - f[n - 1];
      } else {
        this.carry += f[0];
      }
      this.rendered = Math.max(last, first);
      this.t_rendered = t_end;
    }
    /** High-pass filter y[n] = x[n] - x[n-1] + r y[n-1], scaled to -1..1. */
    _pcm(x) {
      const out = new Float32Array(x.length);
      let px = this.hp_x, py = this.hp_y;
      const r = this.r, gain = this.gain;
      for (let k = 0; k < x.length; k++) {
        py = x[k] - px + r * py;
        px = x[k];
        out[k] = Math.max(-1, Math.min(1, py * gain));
      }
      this.hp_x = px;
      this.hp_y = py;
      return out;
    }
    /** Samples rendered since the previous call. */
    take() {
      const chunks = this.chunks;
      this.chunks = [];
      if (chunks.length === 1) return chunks[0];
      const out = new Float32Array(chunks.reduce((s, c) => s + c.length, 0));
      let at = 0;
      for (const c of chunks) {
        out.set(c, at);
        at += c.length;
      }
      return out;
    }
    seconds() {
      return this.now / PIT_HZ2;
    }
  };
  register_module("audio", audio_exports);

  // ../../work/legacy/adapter.js
  var SCANCODES = {
    Escape: 1,
    Minus: 12,
    Equal: 13,
    Backspace: 14,
    Tab: 15,
    BracketLeft: 26,
    BracketRight: 27,
    Enter: 28,
    NumpadEnter: 28,
    ControlLeft: 29,
    ControlRight: 29,
    Semicolon: 39,
    Backquote: 41,
    ShiftLeft: 42,
    ShiftRight: 54,
    Comma: 51,
    Period: 52,
    Slash: 53,
    AltLeft: 56,
    AltRight: 56,
    Space: 57,
    CapsLock: 58,
    NumLock: 69,
    ScrollLock: 70,
    Home: 71,
    ArrowUp: 72,
    PageUp: 73,
    NumpadSubtract: 74,
    ArrowLeft: 75,
    Numpad5: 76,
    ArrowRight: 77,
    NumpadAdd: 78,
    End: 79,
    ArrowDown: 80,
    PageDown: 81,
    Insert: 82,
    Delete: 83,
    F11: 87,
    F12: 88,
    Numpad7: 71,
    Numpad8: 72,
    Numpad9: 73,
    Numpad4: 75,
    Numpad6: 77,
    Numpad1: 79,
    Numpad2: 80,
    Numpad3: 81,
    Numpad0: 82,
    NumpadDecimal: 83,
    Backslash: 73,
    Quote: 79
  };
  for (let d = 1; d <= 9; d++) SCANCODES[`Digit${d}`] = 1 + d;
  SCANCODES.Digit0 = 11;
  for (let n = 1; n <= 10; n++) SCANCODES[`F${n}`] = 58 + n;
  [["QWERTYUIOP", 16], ["ASDFGHJKL", 30], ["ZXCVBNM", 44]].forEach(([row, first]) => [...row].forEach((ch, k) => {
    SCANCODES[`Key${ch}`] = first + k;
  }));
  var SAVE_PREFIX = "metal-mutant-save:";
  var STATEMENTS_PER_CHECK = 2e4;
  var FIRST_LIMIT = 10;
  var MAX_LIMIT = 640;
  var $ = (id) => document.getElementById(id);
  var canvas = $("screen");
  var ctx = canvas.getContext("2d");
  var image = ctx.createImageData(320, 200);
  var pixels = new Uint32Array(image.data.buffer);
  var Suspend = class extends Error {
  };
  var game = null;
  var queue = [];
  var held = /* @__PURE__ */ new Set();
  var checks = 0;
  var limit = FIRST_LIMIT;
  var waiting = false;
  var fresh_input = false;
  var next_time = 0;
  var timer = null;
  var consumed = [];
  var actx = null;
  var out_gain = null;
  var audio_time = 0;
  var muted = storage(() => localStorage.getItem("metal-mutant-muted") === "1", false);
  function open_audio() {
    if (actx || !game) return;
    try {
      actx = new AudioContext();
    } catch {
      return;
    }
    out_gain = actx.createGain();
    out_gain.gain.value = muted ? 0 : 1;
    out_gain.connect(actx.destination);
    game.observer = new SpeakerSound(actx.sampleRate);
    actx.resume();
    sound_label();
  }
  function play_sound() {
    if (!actx || !game.observer) return;
    const pcm = game.observer.take();
    if (!pcm.length || actx.state !== "running") return;
    const now = actx.currentTime;
    if (audio_time < now + 0.02) audio_time = now + 0.06;
    if (audio_time > now + 0.4) return;
    const buffer = actx.createBuffer(1, pcm.length, actx.sampleRate);
    buffer.copyToChannel(pcm, 0);
    const src = actx.createBufferSource();
    src.buffer = buffer;
    src.connect(out_gain);
    src.start(audio_time);
    audio_time += pcm.length / actx.sampleRate;
  }
  function sound_label() {
  }
  function status(text2) {
    if (text2.startsWith("The engine")) window.onClassicError(text2);
  }
  function storage(fn, fallback) {
    try {
      return fn();
    } catch {
      return fallback;
    }
  }
  function to_base64(bytes) {
    let s = "";
    for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768));
    return btoa(s);
  }
  function from_base64(text2) {
    const s = atob(text2);
    const out = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  }
  function mount2(entries) {
    mount(entries);
    const save = store.game.copy();
    storage(() => {
      for (let i = 0; i < localStorage.length; i++) {
        const key2 = localStorage.key(i);
        if (key2.startsWith(SAVE_PREFIX)) save.write(key2.slice(SAVE_PREFIX.length), from_base64(localStorage.getItem(key2)));
      }
    });
    const write = save.write.bind(save), remove = save.remove.bind(save);
    save.write = (name, bytes) => {
      write(name, bytes);
      storage(() => localStorage.setItem(SAVE_PREFIX + name.toUpperCase(), to_base64(save.read(name))));
    };
    save.remove = (name) => {
      storage(() => localStorage.removeItem(SAVE_PREFIX + name.toUpperCase()));
      return remove(name);
    };
    store.save = save;
  }
  function snapshot() {
    const vm = game.vm;
    const fields = {};
    for (const k of Object.keys(vm)) {
      if (k === "mem" || k === "video") continue;
      const v = vm[k];
      fields[k] = Array.isArray(v) ? v.slice() : v instanceof Uint8Array ? v.slice() : v;
    }
    return { mem: vm.mem.m.slice(), fields, frame: game.frame, ticks: game.ticks, typed: game.typed.slice() };
  }
  function restore(s) {
    const vm = game.vm;
    vm.mem.m.set(s.mem);
    for (const k of Object.keys(vm)) if (!(k in s.fields) && k !== "mem" && k !== "video") delete vm[k];
    Object.assign(vm, s.fields);
    game.frame = s.frame;
    game.ticks = s.ticks;
    game.typed = s.typed;
  }
  var SCENE_SETTLE_TICKS = 25;
  var MAIN_IDLE = [245, 246];
  var SAVE_SCRIPT = [97, 0, 0, 0, 0, 103, 66];
  var SAVE_SCRIPT_AT = 524288;
  var autosave_on = storage(() => localStorage.getItem("metal-mutant-autosave") !== "0", true);
  var scene = null;
  var scene_since = 0;
  var scene_saved = false;
  function main_var(off, size) {
    const vm = game.vm;
    const a = vm.g16(1141) * 16 + (vm.g16(1139) + off & 65535);
    return size === 1 ? vm.mem.r8(a) : vm.mem.r16(a);
  }
  function main_idle() {
    const at = main_var(-6, 2) * 16 + main_var(-8, 2) - (main_var(-18, 2) * 16 + main_var(-20, 2));
    return MAIN_IDLE.includes(at);
  }
  function hero_record() {
    const vm = game.vm;
    const table = vm.g16(1097);
    let h = 0;
    for (let n = 0; n < 256; n++) {
      const rec = vm.g16(table + h & 65535);
      if (rec && vm.mem.r16(vm.es * 16 + (rec - 16 & 65535)) === 1) return rec;
      h = vm.g16(table + h + 4 & 65535);
      if (h === 0) return 0;
    }
    return 0;
  }
  function request_save(hero) {
    const vm = game.vm;
    const kept = vm.mem.m.slice(SAVE_SCRIPT_AT, SAVE_SCRIPT_AT + SAVE_SCRIPT.length);
    const regs = {
      bp: vm.bp,
      ds: vm.ds,
      si: vm.si,
      dx: vm.dx,
      cx: vm.cx,
      bx: vm.bx,
      object_gone: vm.object_gone,
      restart_pass: vm.restart_pass
    };
    const main_flag = vm.g8(1174);
    vm.mem.m.set(SAVE_SCRIPT, SAVE_SCRIPT_AT);
    Object.assign(vm, { bp: hero, ds: SAVE_SCRIPT_AT >> 4, si: 0 });
    vm.sg8(1174, 1);
    try {
      vm.run_script();
    } finally {
      vm.sg8(1174, main_flag);
      Object.assign(vm, regs);
      vm.mem.m.set(kept, SAVE_SCRIPT_AT);
    }
  }
  function autosave_check() {
    if (!autosave_on) return;
    const hero = hero_record();
    if (!hero) {
      scene = null;
      return;
    }
    if (main_var(184, 2) === 65535) return;
    const here = `${main_var(189, 1)}:${main_var(190, 2)}`;
    if (here !== scene) {
      scene = here;
      scene_since = game.ticks;
      scene_saved = false;
      return;
    }
    if (!scene_saved && game.ticks - scene_since >= SCENE_SETTLE_TICKS && main_idle()) {
      request_save(hero);
      scene_saved = true;
      status("Autosaved: LOAD in the menu continues from this scene.");
    }
  }
  function take_events() {
    const pressed = /* @__PURE__ */ new Set();
    let n = 0;
    for (; n < queue.length; n++) {
      const [sc, down] = queue[n];
      if (down) pressed.add(sc);
      else if (pressed.has(sc)) break;
    }
    return queue.splice(0, n);
  }
  function run_frame() {
    const s = snapshot();
    consumed = take_events();
    for (const [sc, down] of consumed) game.key(sc, down);
    checks = 0;
    fresh_input = false;
    try {
      const ticks = game.step();
      limit = FIRST_LIMIT;
      waiting = false;
      return ticks;
    } catch (ex) {
      if (!(ex instanceof Suspend)) throw ex;
      restore(s);
      queue = consumed.concat(queue);
      if (limit < MAX_LIMIT) limit *= 4;
      waiting = true;
      return 0;
    }
  }
  function typed_key() {
    while (queue.length) {
      const ev = queue.shift();
      consumed.push(ev);
      game.key(ev[0], ev[1]);
      if (ev[1] && game.vm.g8(1673)) return game.vm.g8(1673);
    }
    throw new Suspend("a text-input statement waits for keys");
  }
  function script_interrupt() {
    if (queue.length) {
      const ev = queue.shift();
      consumed.push(ev);
      game.key(ev[0], ev[1]);
      checks = 0;
      return;
    }
    checks += 1;
    if (checks >= limit) throw new Suspend("a script waits for the keyboard or the timer");
  }
  function show() {
    const [indices, palette3] = game.screen();
    const pal = new Uint32Array(16);
    for (let i = 0; i < 16; i++) {
      const c = palette3.length === 48 ? [palette3[3 * i], palette3[3 * i + 1], palette3[3 * i + 2]] : palette3[i];
      pal[i] = 4278190080 | c[2] << 16 | c[1] << 8 | c[0];
    }
    for (let i = 0; i < 64e3; i++) pixels[i] = pal[indices[i] & 15];
    ctx.putImageData(image, 0, 0);
  }
  function loop() {
    timer = null;
    try {
      if (waiting && !fresh_input && (limit >= MAX_LIMIT || performance.now() < next_time)) {
        timer = setTimeout(loop, 50);
        return;
      }
      const ticks = run_frame();
      if (ticks) {
        show();
        play_sound();
        autosave_check();
        next_time += ticks * TICK_SECONDS * 1e3;
      } else {
        next_time = performance.now() + 50;
      }
      const now = performance.now();
      if (next_time < now - 250) next_time = now;
      timer = setTimeout(loop, Math.max(0, next_time - now));
    } catch (ex) {
      status(ex && ex.name === "ProgramExit" ? `The game ended: ${ex.message}` : `The engine stopped: ${ex && ex.stack || ex}`);
      console.error(ex);
    }
  }
  function key_event2(e, down) {
    open_audio();
    const sc = SCANCODES[e.code];
    if (sc === void 0 || !game) return;
    e.preventDefault();
    if (down && e.repeat) return;
    if (down === held.has(e.code)) return;
    if (down) held.add(e.code);
    else held.delete(e.code);
    queue.push([sc, down]);
    if (waiting) {
      fresh_input = true;
      if (timer !== null) clearTimeout(timer);
      timer = setTimeout(loop, 0);
    }
  }
  function release() {
    for (const code of held) queue.push([SCANCODES[code], false]);
    held.clear();
  }
  function pause() {
    release();
    clearTimeout(timer);
    timer = null;
    if (actx) actx.suspend();
  }
  window.Classic = {
    start(files) {
      pause();
      if (actx) actx.close();
      actx = null;
      queue = [];
      consumed = [];
      checks = 0;
      limit = FIRST_LIMIT;
      waiting = false;
      fresh_input = false;
      scene = null;
      audio_time = 0;
      mount2(files);
      game = new Game(5);
      game.vm.interrupt_every = STATEMENTS_PER_CHECK;
      game.vm.interrupt_hook = script_interrupt;
      game.vm.key_source = typed_key;
      open_audio();
      next_time = performance.now();
      loop();
    },
    key: key_event2,
    pause,
    resume() {
      clearTimeout(timer);
      if (actx) actx.resume();
      next_time = performance.now();
      loop();
    },
    volume(v) {
      if (out_gain) out_gain.gain.value = v;
    },
    get frame() {
      return game?.frame || 0;
    }
  };
})();
