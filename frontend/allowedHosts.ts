// Reads ACCOUNTABLE_ALLOWED_HOSTS for Vite's own host check, with the same
// rules as the backend's backend/config.py (see docs/security_fix.md):
// - a name such as crm.example.com, or *.example.com for its subdomains;
// - a bare * is refused, since it would answer to any host name;
// - so is anything with a scheme, a port or a path.
// Vite writes a subdomain wildcard as ".example.com", so "*." is turned into
// ".". Vite's form also lets in example.com itself, which the backend still
// refuses unless it's listed too.
export function viteAllowedHosts(setting: string | undefined): string[] {
  const hosts: string[] = [];
  for (const raw of (setting ?? "").split(",")) {
    const name = raw.trim().toLowerCase();
    if (!name) continue;
    if (name === "*") {
      throw new Error(
        "ACCOUNTABLE_ALLOWED_HOSTS can't be *, which would answer to any host name. " +
          "List each name, such as crm.example.com, or its subdomains, such as *.example.com.",
      );
    }
    const bare = name.startsWith("*.") ? name.slice(2) : name;
    if (!bare || /[*:/\s]/.test(bare)) {
      throw new Error(
        "ACCOUNTABLE_ALLOWED_HOSTS takes host names only, such as crm.example.com or *.example.com, " +
          `without https:// or a port. This one isn't: ${raw.trim()}`,
      );
    }
    const vite = name.startsWith("*.") ? name.slice(1) : name;
    if (!hosts.includes(vite)) hosts.push(vite);
  }
  return hosts;
}
