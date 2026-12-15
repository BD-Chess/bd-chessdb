export const ENGINE_BUILD = {"webVersion":"0.2","engineRevision":"396fd77767ec8c6c2b8adc1250503075fe181ffe","sharedMemoryPages":18,"wasmSha256":{"serial":"d8a1b6cc5440ad8aeda0a9f23a2382ad7f328dfde48a55d12b801441217a9c41","shared":"eb37c6779fe125af370dd94f920902b0e84780a73ed32a767143f31c709839aa"}};
export const R9H_BUILD = {"webVersion":"0.2-r9n-finland","engineRevision":"07cf640662f5744cd12140cccf6c1a261c00432b","sharedMemoryPages":19,"wasmSha256":{"serial":"d3eb9ce483504ca9541a9d0f2d1b74038eb0e5c52d6a97058760ff962b6f6834","shared":"1b7d9535b794297880884d277a9dfc9a6987edb1390debe7417f46b91c8736f0"}};
export const RD_R9H_SERIAL_SHA256 = "d3eb9ce483504ca9541a9d0f2d1b74038eb0e5c52d6a97058760ff962b6f6834";
export const RD_R9H_SHARED_SHA256 = "1b7d9535b794297880884d277a9dfc9a6987edb1390debe7417f46b91c8736f0";
export const WEB_APP_VERSION = '0.2.15';

export function createSharedSolverMemory(build) {
  return new WebAssembly.Memory({ initial: build.sharedMemoryPages, maximum: 65536, shared: true });
}
