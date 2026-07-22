export function codePrefix(type: string) {
  return type === "enhancement" ? "ENH" : "BUG";
}

export function generateCode(type: string, id: number) {
  return `${codePrefix(type)}-${String(id).padStart(4, "0")}`;
}
