export const ENGINE_BUILD = {"webVersion":"0.2","engineRevision":"396fd77767ec8c6c2b8adc1250503075fe181ffe","sharedMemoryPages":18,"wasmSha256":{"serial":"d8a1b6cc5440ad8aeda0a9f23a2382ad7f328dfde48a55d12b801441217a9c41","shared":"eb37c6779fe125af370dd94f920902b0e84780a73ed32a767143f31c709839aa"}};
export const R9H_BUILD = {"webVersion":"0.2-r9n-finland","engineRevision":"07cf640662f5744cd12140cccf6c1a261c00432b","sharedMemoryPages":19,"wasmSha256":{"serial":"0c3c6d9e2749b52cfaeea82158470312207c9d7e30129f8c88e8fb3ec1c90a9b","shared":"11d8f90d9dc28f0557e89900daa86061f1824eaf92cba86ad2c8c42e3b3f1cc2"}};
export const RD_R9H_SERIAL_SHA256 = "c4fa8802730452ac89b08fcb87c17917e58352d03bc709aff128341210cfa791";
export const RD_R9H_SHARED_SHA256 = "15925fd7a57cddf5327a81a20347843cb46a5a741b089df4bc68613466c1b799";
export const WEB_APP_VERSION = '0.2.15';

export function createSharedSolverMemory(build) {
  return new WebAssembly.Memory({ initial: build.sharedMemoryPages, maximum: 65536, shared: true });
}
