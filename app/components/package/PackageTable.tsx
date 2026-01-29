import { VersionBadge } from "~/components/ui";
import type { PackageInfo } from "~/types/package";

interface PackageTableProps {
  packages: PackageInfo[];
  onPackageClick: (pkg: PackageInfo) => void;
}

export function PackageTable({
  packages,
  onPackageClick,
}: PackageTableProps) {
  return (
    <div className="overflow-x-auto rounded-xl border-2 border-red-900/40 bg-gradient-to-br from-gray-900 via-gray-900 to-red-950/20">
      <table className="w-full">
        <thead>
          <tr className="border-b-2 border-red-900/40 bg-gradient-to-r from-red-950/30 to-transparent">
            <th className="px-4 py-3 text-left text-sm font-bold text-red-400">
              パッケージ名
            </th>
            <th className="px-4 py-3 text-left text-sm font-bold text-red-400">
              現在
            </th>
            <th className="px-4 py-3 text-left text-sm font-bold text-red-400">
              最新
            </th>
            <th className="px-4 py-3 text-left text-sm font-bold text-red-400">
              状態
            </th>
          </tr>
        </thead>
        <tbody>
          {packages.map((pkg, index) => (
            <tr
              key={pkg.name}
              className={`
                border-b border-red-900/20
                transition-all duration-300 cursor-pointer
                hover:bg-red-950/30 hover:shadow-[inset_0_0_20px_rgba(220,38,38,0.1)]
                ${index % 2 === 0 ? 'bg-gray-900/50' : 'bg-gray-900/30'}
              `}
              onClick={() => onPackageClick(pkg)}
            >
              <td className="px-4 py-3">
                <div>
                  <span className="font-medium text-gray-100 hover:text-orange-400 transition-colors">
                    {pkg.name}
                  </span>
                  {pkg.description && (
                    <p className="text-sm text-gray-500 truncate max-w-md">
                      {pkg.description}
                    </p>
                  )}
                </div>
              </td>
              <td className="px-4 py-3 font-mono text-sm text-gray-300">
                {pkg.currentVersion}
              </td>
              <td className="px-4 py-3 font-mono text-sm text-gray-300">
                {pkg.latestVersion}
              </td>
              <td className="px-4 py-3">
                <VersionBadge updateType={pkg.updateType} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
