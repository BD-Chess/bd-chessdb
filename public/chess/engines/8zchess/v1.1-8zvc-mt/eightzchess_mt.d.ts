/* tslint:disable */
/* eslint-disable */
/**
 * Signal all helper workers to exit cleanly.
 */
export function wasm_mt_shutdown(): void;
/**
 * Returns whether NNUE weights are already decompressed in memory.
 */
export function is_nnue_loaded(): boolean;
/**
 * Decompress and install the zstd-compressed CC0 NNUE network once in shared WASM memory.
 */
export function load_nnue_zst(zst_bytes: Uint8Array): string;
/**
 * Returns bitmask of helper workers currently parked in `wasm_mt_helper_loop`.
 */
export function wasm_mt_ready_mask(): number;
/**
 * Entry point run once inside each helper Web Worker (0-based helper_idx = 0..6 for threads 2..8).
 */
export function wasm_mt_helper_loop(helper_idx: number): void;
/**
 * 8zChess (`8zVC` C110_CV) browser UCI engine instance with SharedArrayBuffer Lazy SMP.
 */
export class Engine {
  free(): void;
  [Symbol.dispose](): void;
  last_depth(): number;
  last_nodes(): bigint;
  last_score(): number;
  /**
   * Return engine identification string.
   */
  engine_info(): string;
  get_hash_mb(): number;
  get_threads(): number;
  /**
   * Resize transposition table (1..=256 MiB in browser).
   */
  set_hash_mb(hash_mb: number): void;
  /**
   * Configure Lazy SMP thread count (1..=8).
   */
  set_threads(threads: number): void;
  /**
   * Load a FEN position.
   */
  set_position(fen: string): string;
  last_bestmove(): string;
  /**
   * Return byte pointer into shared WASM memory for instant cross-thread atomic stop.
   */
  stop_flag_ptr(): number;
  /**
   * Configure 0-Float Q10 DCC-TM switches (defaults to C110_CV).
   */
  set_dcc_options(use_dcc: boolean, collapse: boolean, volatile: boolean, sustained: boolean): void;
  /**
   * Return current board FEN.
   */
  fen(): string;
  /**
   * Create a new 8zChess browser engine instance (requires `load_nnue_zst` first).
   */
  constructor(hash_mb?: number | null, threads?: number | null);
  /**
   * Run canonical Viridithas/8zVC bench across 50 positions (1T = bit-exact 3,749,873 at d14).
   */
  bench(depth?: number | null, max_positions?: number | null): string;
  /**
   * Clear TT and reset board to starting position (`ucinewgame`).
   */
  reset(): void;
  /**
   * Run a Lazy SMP search with depth, nodes, movetime (ms), multi_pv (1..=10), and optional space-separated searchmoves.
   */
  go_search(depth: number, nodes: bigint, movetime_ms: number, multi_pv: number, search_moves: string, on_info?: Function | null): string;
  /**
   * Play a UCI coordinate move (e.g. `e2e4`, `e7e8q`) on the current board.
   */
  make_move(uci_move: string): string;
}

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
  readonly __wbg_engine_free: (a: number, b: number) => void;
  readonly engine_bench: (a: number, b: number, c: number) => [number, number, number, number];
  readonly engine_engine_info: (a: number) => [number, number];
  readonly engine_fen: (a: number) => [number, number];
  readonly engine_get_hash_mb: (a: number) => number;
  readonly engine_get_threads: (a: number) => number;
  readonly engine_go_search: (a: number, b: number, c: bigint, d: number, e: number, f: number, g: number, h: number) => [number, number, number, number];
  readonly engine_last_bestmove: (a: number) => [number, number];
  readonly engine_last_depth: (a: number) => number;
  readonly engine_last_nodes: (a: number) => bigint;
  readonly engine_last_score: (a: number) => number;
  readonly engine_make_move: (a: number, b: number, c: number) => [number, number, number, number];
  readonly engine_new: (a: number, b: number) => [number, number, number];
  readonly engine_reset: (a: number) => void;
  readonly engine_set_dcc_options: (a: number, b: number, c: number, d: number, e: number) => void;
  readonly engine_set_hash_mb: (a: number, b: number) => void;
  readonly engine_set_position: (a: number, b: number, c: number) => [number, number, number, number];
  readonly engine_set_threads: (a: number, b: number) => void;
  readonly engine_stop_flag_ptr: (a: number) => number;
  readonly is_nnue_loaded: () => number;
  readonly load_nnue_zst: (a: number, b: number) => [number, number, number, number];
  readonly viridithas_bishop_attacks: (a: number, b: bigint) => bigint;
  readonly viridithas_king_attacks: (a: number) => bigint;
  readonly viridithas_knight_attacks: (a: number) => bigint;
  readonly viridithas_lsb: (a: bigint) => number;
  readonly viridithas_pawn_attacks: (a: number, b: number) => bigint;
  readonly viridithas_popcount: (a: bigint) => number;
  readonly viridithas_poplsb: (a: number) => bigint;
  readonly viridithas_queen_attacks: (a: number, b: bigint) => bigint;
  readonly viridithas_rook_attacks: (a: number, b: bigint) => bigint;
  readonly wasm_mt_helper_loop: (a: number) => void;
  readonly wasm_mt_ready_mask: () => number;
  readonly wasm_mt_shutdown: () => void;
  readonly memory: WebAssembly.Memory;
  readonly __wbindgen_exn_store: (a: number) => void;
  readonly __externref_table_alloc: () => number;
  readonly __wbindgen_externrefs: WebAssembly.Table;
  readonly __wbindgen_malloc: (a: number, b: number) => number;
  readonly __externref_table_dealloc: (a: number) => void;
  readonly __wbindgen_free: (a: number, b: number, c: number) => void;
  readonly __wbindgen_realloc: (a: number, b: number, c: number, d: number) => number;
  readonly __wbindgen_thread_destroy: (a?: number, b?: number, c?: number) => void;
  readonly __wbindgen_start: (a: number) => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;
/**
* Instantiates the given `module`, which can either be bytes or
* a precompiled `WebAssembly.Module`.
*
* @param {{ module: SyncInitInput, memory?: WebAssembly.Memory, thread_stack_size?: number }} module - Passing `SyncInitInput` directly is deprecated.
* @param {WebAssembly.Memory} memory - Deprecated.
*
* @returns {InitOutput}
*/
export function initSync(module: { module: SyncInitInput, memory?: WebAssembly.Memory, thread_stack_size?: number } | SyncInitInput, memory?: WebAssembly.Memory): InitOutput;

/**
* If `module_or_path` is {RequestInfo} or {URL}, makes a request and
* for everything else, calls `WebAssembly.instantiate` directly.
*
* @param {{ module_or_path: InitInput | Promise<InitInput>, memory?: WebAssembly.Memory, thread_stack_size?: number }} module_or_path - Passing `InitInput` directly is deprecated.
* @param {WebAssembly.Memory} memory - Deprecated.
*
* @returns {Promise<InitOutput>}
*/
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput>, memory?: WebAssembly.Memory, thread_stack_size?: number } | InitInput | Promise<InitInput>, memory?: WebAssembly.Memory): Promise<InitOutput>;
