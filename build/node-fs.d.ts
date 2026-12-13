// Just the one Node function the build code uses, so the project needs no @types/node.
declare module 'node:fs' {
  export function readFileSync(path: URL, encoding: 'utf8'): string;
}
