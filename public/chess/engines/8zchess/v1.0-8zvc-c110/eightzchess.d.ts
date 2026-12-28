/* tslint:disable */
/* eslint-disable */
/**
 * Decompress and install the zstd-compressed CC0 NNUE network once in WASM memory.
 */
export function load_nnue_zst(zst_bytes: Uint8Array): string;
/**
 * Returns whether NNUE weights are already decompressed in memory.
 */
export function is_nnue_loaded(): boolean;
/**
 * 8zChess (`8zVC` C110_CV) browser UCI engine instance.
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
  /**
   * Resize transposition table (capped to 1..=64 MiB in browser).
   */
  set_hash_mb(hash_mb: number): void;
  /**
   * Load a FEN position.
   */
  set_position(fen: string): string;
  last_bestmove(): string;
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
  constructor(hash_mb?: number | null);
  /**
   * Run canonical Viridithas/8zVC bench across all 50 positions at `depth` (default 14) to verify determinism.
   */
  bench(depth?: number | null, max_positions?: number | null): string;
  /**
   * Clear TT and reset board to starting position (`ucinewgame`).
   */
  reset(): void;
  /**
   * Run a search with depth, nodes, movetime (ms), multi_pv (1..=10), and optional space-separated searchmoves.
   */
  go_search(depth: number, nodes: bigint, movetime_ms: number, multi_pv: number, search_moves: string, on_info?: Function | null): string;
  /**
   * Play a UCI coordinate move (e.g. `e2e4`, `e7e8q`) on the current board.
   */
  make_move(uci_move: string): string;
}

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
  readonly memory: WebAssembly.Memory;
  readonly __wbg_engine_free: (a: number, b: number) => void;
  readonly engine_bench: (a: number, b: number, c: number, d: number) => void;
  readonly engine_engine_info: (a: number, b: number) => void;
  readonly engine_fen: (a: number, b: number) => void;
  readonly engine_go_search: (a: number, b: number, c: number, d: bigint, e: number, f: number, g: number, h: number, i: number) => void;
  readonly engine_last_bestmove: (a: number, b: number) => void;
  readonly engine_last_depth: (a: number) => number;
  readonly engine_last_nodes: (a: number) => bigint;
  readonly engine_last_score: (a: number) => number;
  readonly engine_make_move: (a: number, b: number, c: number, d: number) => void;
  readonly engine_new: (a: number, b: number) => void;
  readonly engine_reset: (a: number) => void;
  readonly engine_set_dcc_options: (a: number, b: number, c: number, d: number, e: number) => void;
  readonly engine_set_hash_mb: (a: number, b: number) => void;
  readonly engine_set_position: (a: number, b: number, c: number, d: number) => void;
  readonly is_nnue_loaded: () => number;
  readonly load_nnue_zst: (a: number, b: number, c: number) => void;
  readonly viridithas_bishop_attacks: (a: number, b: bigint) => bigint;
  readonly viridithas_king_attacks: (a: number) => bigint;
  readonly viridithas_knight_attacks: (a: number) => bigint;
  readonly viridithas_lsb: (a: bigint) => number;
  readonly viridithas_pawn_attacks: (a: number, b: number) => bigint;
  readonly viridithas_popcount: (a: bigint) => number;
  readonly viridithas_poplsb: (a: number) => bigint;
  readonly viridithas_queen_attacks: (a: number, b: bigint) => bigint;
  readonly viridithas_rook_attacks: (a: number, b: bigint) => bigint;
  readonly __wbindgen_export: (a: number) => void;
  readonly __wbindgen_add_to_stack_pointer: (a: number) => number;
  readonly __wbindgen_export2: (a: number, b: number) => number;
  readonly __wbindgen_export3: (a: number, b: number, c: number) => void;
  readonly __wbindgen_export4: (a: number, b: number, c: number, d: number) => number;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;
/**
* Instantiates the given `module`, which can either be bytes or
* a precompiled `WebAssembly.Module`.
*
* @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
*
* @returns {InitOutput}
*/
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
* If `module_or_path` is {RequestInfo} or {URL}, makes a request and
* for everything else, calls `WebAssembly.instantiate` directly.
*
* @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
*
* @returns {Promise<InitOutput>}
*/
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
