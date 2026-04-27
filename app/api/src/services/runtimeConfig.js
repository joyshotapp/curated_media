export function useMockServices() {
  return String(process.env.USE_MOCK_SERVICES || "true").toLowerCase() !== "false";
}

export function currentRuntimeMode() {
  return useMockServices() ? "mock" : "real";
}
