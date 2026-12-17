export const ENGINE_BUILD = {"webVersion":"0.2","engineRevision":"396fd77767ec8c6c2b8adc1250503075fe181ffe","sharedMemoryPages":18,"wasmSha256":{"serial":"d8a1b6cc5440ad8aeda0a9f23a2382ad7f328dfde48a55d12b801441217a9c41","shared":"eb37c6779fe125af370dd94f920902b0e84780a73ed32a767143f31c709839aa"}};
export const R9H_BUILD = {"webVersion":"0.2-r9n-finland","engineRevision":"07cf640662f5744cd12140cccf6c1a261c00432b","sharedMemoryPages":19,"wasmSha256":{"serial":"7be192c3eb819fe7bf53af907f7e14ca9d448d5bc89a88468e1f9091cbabbefb","shared":"985080117fde57ca5abe0490a92ec2f7201153193f4609386a920bd1ac139d28"}};
export const RD_R9H_SERIAL_SHA256 = "9076004f9ad3e2954152a0aa4b44acb29ca4e5f6385dd4478da99363b115087c";
export const RD_R9H_SHARED_SHA256 = "84082f6e56b82861f233ccefde5eb4d4871059091cabbec70fde44490efcc1e2";
export const WEB_APP_VERSION = '0.2.18';

export function createSharedSolverMemory(build) {
  return new WebAssembly.Memory({ initial: build.sharedMemoryPages, maximum: 65536, shared: true });
}
