/** Nama peran untuk ditampilkan (bahasa Indonesia). */
const LABELS: Record<string, string> = {
  superadmin: 'Superadmin',
  admin: 'Admin',
  manager: 'Manager',
  technician: 'Teknisi',
  viewer: 'Viewer',
  customer: 'Pelanggan',
};

export function roleLabel(role?: string | null, upper = false): string {
  const key = String(role || '').toLowerCase();
  const label = LABELS[key] || (role ? String(role) : '');
  return upper ? label.toUpperCase() : label;
}
