/** Compare package versions using SemVer precedence. Build metadata is ignored. */
export function comparePackageVersions(left: string, right: string): number {
  const parse = (input: string) => {
    const value = input.trim().replace(/^[v=]/i, '').split('+', 1)[0];
    const match = /^(\d+(?:\.\d+)*)(?:-([0-9A-Za-z.-]+))?$/.exec(value);
    if (!match) return null;
    return { core: match[1].split('.').map((part) => Number(part)), prerelease: match[2]?.split('.') ?? null };
  };
  const a = parse(left);
  const b = parse(right);
  if (!a || !b) return left.localeCompare(right, undefined, { numeric: true, sensitivity: 'case' });
  const width = Math.max(a.core.length, b.core.length);
  for (let index = 0; index < width; index += 1) {
    const difference = (a.core[index] ?? 0) - (b.core[index] ?? 0);
    if (difference) return difference > 0 ? 1 : -1;
  }
  if (a.prerelease === null && b.prerelease === null) return 0;
  if (a.prerelease === null) return 1;
  if (b.prerelease === null) return -1;
  const prereleaseWidth = Math.max(a.prerelease.length, b.prerelease.length);
  for (let index = 0; index < prereleaseWidth; index += 1) {
    if (a.prerelease[index] === undefined) return -1;
    if (b.prerelease[index] === undefined) return 1;
    const av = a.prerelease[index];
    const bv = b.prerelease[index];
    if (av === bv) continue;
    const an = /^\d+$/.test(av);
    const bn = /^\d+$/.test(bv);
    if (an && bn) return Number(av) > Number(bv) ? 1 : -1;
    if (an !== bn) return an ? -1 : 1;
    return av > bv ? 1 : -1;
  }
  return 0;
}
