import '@testing-library/jest-dom'

// fake-indexeddb が使う structuredClone が jsdom 環境に存在しない場合のポリフィル
if (typeof globalThis.structuredClone === 'undefined') {
  globalThis.structuredClone = <T>(obj: T): T => JSON.parse(JSON.stringify(obj))
}
