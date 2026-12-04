export function singleParam(value: string | string[] | undefined, length = 120) {
  return typeof value === "string" ? value.trim().slice(0, length) : "";
}
