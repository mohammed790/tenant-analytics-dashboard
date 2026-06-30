import { TENANTS } from '../../../mocks/tenants';

interface TenantSwitcherProps {
  tenantId: string;
  onSelect: (id: string) => void;
}

export function TenantSwitcher({ tenantId, onSelect }: TenantSwitcherProps) {
  return (
    <div className="tenant-switcher" role="tablist" aria-label="Select tenant">
      {TENANTS.map((tenant) => {
        const isActive = tenant.id === tenantId;
        return (
          <button
            key={tenant.id}
            role="tab"
            aria-selected={isActive}
            id={`tab-${tenant.id}`}
            className={`tenant-tab${isActive ? ' tenant-tab--active' : ''}`}
            onClick={() => onSelect(tenant.id)}
          >
            <span className="tenant-tab__dot" />
            {tenant.name}
          </button>
        );
      })}
    </div>
  );
}
