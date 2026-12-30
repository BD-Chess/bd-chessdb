export const ENGINE_BUILD = {"webVersion":"0.2","engineRevision":"396fd77767ec8c6c2b8adc1250503075fe181ffe","sharedMemoryPages":18,"wasmSha256":{"serial":"d8a1b6cc5440ad8aeda0a9f23a2382ad7f328dfde48a55d12b801441217a9c41","shared":"eb37c6779fe125af370dd94f920902b0e84780a73ed32a767143f31c709839aa"}};
export const R9H_BUILD = {"webVersion":"0.2-v83-certified","engineRevision":"v83-local-ab-8znas-pass","sharedMemoryPages":19,"wasmSha256":{"serial":"b37ac640aac335b93ad70040893e93590a799b207e521561963e089cd7dbef0b","shared":"64476c132e12ca3a2ae4f39a1473d97b9103730a298cfbff64dca5770afb32bb"}};
export const RD_R9H_SERIAL_SHA256 = "b37ac640aac335b93ad70040893e93590a799b207e521561963e089cd7dbef0b";
export const RD_R9H_SHARED_SHA256 = "64476c132e12ca3a2ae4f39a1473d97b9103730a298cfbff64dca5770afb32bb";
export const WEB_APP_VERSION = '0.2.22';

export function createSharedSolverMemory(build) {
  return new WebAssembly.Memory({ initial: build.sharedMemoryPages, maximum: 6160, shared: true });
}
