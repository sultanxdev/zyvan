'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/lib/auth-context';
import {
  apiClient,
  TenantRecord,
  OrganizationMember,
  AuditLogEntry,
  BillingSummary,
} from '@/lib/api-client';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Icon } from '@/components/ui/icon';
import {
  Tick01Icon,
  PlusSignIcon,
  Delete02Icon,
  Alert01Icon,
} from '@hugeicons/core-free-icons';

type SettingsTab = 'project' | 'team' | 'audit' | 'billing';

export default function SettingsPage() {
  const { organization, project, switchProject, refreshProjects } = useAuth();
  const [tab, setTab] = useState<SettingsTab>('project');
  const [projectName, setProjectName] = useState(project?.name || '');
  const [newProjectName, setNewProjectName] = useState('');
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Tenants
  const [tenants, setTenants] = useState<TenantRecord[]>([]);
  const [tenantExternalId, setTenantExternalId] = useState('');
  const [tenantName, setTenantName] = useState('');

  // Team
  const [members, setMembers] = useState<OrganizationMember[]>([]);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('member');
  const [teamNotice, setTeamNotice] = useState<string | null>(null);

  // Audit & Billing
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [billing, setBilling] = useState<BillingSummary | null>(null);

  useEffect(() => {
    setProjectName(project?.name || '');
  }, [project?.id, project?.name]);

  const loadTabData = useCallback(async () => {
    setError(null);
    try {
      if (tab === 'project') {
        const list = await apiClient.getTenants();
        setTenants(list);
      } else if (tab === 'team' && organization) {
        const m = await apiClient.listMembers(organization.id);
        setMembers(m);
      } else if (tab === 'audit' && organization) {
        const logs = await apiClient.listAuditLogs(organization.id);
        setAuditLogs(logs);
      } else if (tab === 'billing') {
        const summary = await apiClient.getBillingSummary();
        setBilling(summary);
      }
    } catch (err: any) {
      setError(err?.message || 'Unable to load settings data.');
    }
  }, [tab, organization]);

  useEffect(() => {
    loadTabData();
  }, [loadTabData, project?.id]);

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!project || !projectName.trim()) return;
    setError(null);
    try {
      const updated = await apiClient.updateProject(project.id, projectName.trim());
      switchProject({ ...project, name: updated.name });
      await refreshProjects();
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err: any) {
      setError(err?.message || 'Failed to rename project');
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;
    setError(null);
    try {
      const created = await apiClient.createProject(newProjectName.trim());
      setNewProjectName('');
      await refreshProjects();
      switchProject({
        id: created.id,
        organizationId: created.organizationId,
        name: created.name,
        slug: created.slug,
        plan: created.plan,
        status: created.status,
      });
    } catch (err: any) {
      setError(err?.message || 'Failed to create project');
    }
  };

  const handleCreateTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenantExternalId.trim() || !tenantName.trim()) return;
    setError(null);
    try {
      await apiClient.createTenant({
        externalId: tenantExternalId.trim(),
        name: tenantName.trim(),
      });
      setTenantExternalId('');
      setTenantName('');
      await loadTabData();
    } catch (err: any) {
      setError(err?.message || 'Failed to create tenant');
    }
  };

  const handleInviteMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!organization || !inviteEmail.trim()) return;
    setError(null);
    setTeamNotice(null);
    try {
      const targetEmail = inviteEmail.trim();
      await apiClient.inviteMember(organization.id, targetEmail, inviteRole);
      setInviteEmail('');
      setTeamNotice(`Invitation sent to ${targetEmail} (${inviteRole}).`);
      await loadTabData();
    } catch (err: any) {
      setError(err?.message || 'Failed to invite team member');
    }
  };

  const handleRoleChange = async (memberId: string, nextRole: string) => {
    if (!organization) return;
    setError(null);
    setTeamNotice(null);
    try {
      await apiClient.updateMemberRole(organization.id, memberId, nextRole);
      setTeamNotice(`Updated member role to ${nextRole}.`);
      await loadTabData();
    } catch (err: any) {
      setError(err?.message || 'Failed to update member role');
    }
  };

  const handleCheckout = async () => {
    setError(null);
    try {
      const { url } = await apiClient.createBillingCheckout('monthly');
      window.location.href = url;
    } catch (err: any) {
      setError(err?.message || 'Billing checkout unavailable');
    }
  };

  const handlePortal = async () => {
    setError(null);
    try {
      const { url } = await apiClient.createBillingPortal();
      window.location.href = url;
    } catch (err: any) {
      setError(err?.message || 'Customer portal unavailable');
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="pb-2 border-b border-border/80">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
          Workspace &amp; Project Settings
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground mt-1">
          Configure projects, multi-tenant consumer quotas, team RBAC, audit trails, and billing
        </p>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-border/80 pb-3 font-mono text-xs">
        {(
          [
            { id: 'project', label: 'Projects & Tenants' },
            { id: 'team', label: 'Team & RBAC' },
            { id: 'audit', label: 'Audit Logs' },
            { id: 'billing', label: 'Billing & Quotas' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-2 rounded-lg transition-colors cursor-pointer ${
              tab === t.id
                ? 'bg-zinc-950 text-white font-semibold'
                : 'bg-white border border-border text-zinc-700 hover:bg-secondary/60'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-mono text-red-700 flex items-center gap-2">
          <Icon icon={Alert01Icon} size={16} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {tab === 'project' && (
        <div className="space-y-6">
          <Card className="bg-white border-border shadow-xs">
            <form onSubmit={handleSaveProject}>
              <CardHeader className="p-5 pb-3">
                <CardTitle className="text-base font-semibold">Active Project</CardTitle>
                <CardDescription className="text-xs">
                  Organization: <strong>{organization?.name}</strong>
                </CardDescription>
              </CardHeader>
              <CardContent className="p-5 space-y-4 font-mono text-xs">
                <div>
                  <label className="block text-zinc-800 font-semibold mb-1">PROJECT NAME</label>
                  <input
                    type="text"
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-white text-foreground focus:outline-none focus:ring-2 focus:ring-zinc-950 text-sm"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-zinc-500 mb-1">PROJECT ID</label>
                    <div className="p-2 rounded-lg bg-secondary text-zinc-700 truncate">{project?.id}</div>
                  </div>
                  <div>
                    <label className="block text-zinc-500 mb-1">WORKSPACE PLAN</label>
                    <div className="p-2 rounded-lg bg-secondary text-zinc-900 font-bold uppercase">
                      {project?.plan || 'developer'}
                    </div>
                  </div>
                </div>
              </CardContent>
              <CardFooter className="p-5 pt-3 border-t border-border/60 flex items-center justify-between">
                <span className="text-xs font-mono">
                  {saved && (
                    <span className="text-[#00DC5A] flex items-center gap-1">
                      <Icon icon={Tick01Icon} size={14} /> Saved
                    </span>
                  )}
                </span>
                <Button variant="glow" size="sm" type="submit">
                  Save Project
                </Button>
              </CardFooter>
            </form>
          </Card>

          <Card className="bg-white border-border shadow-xs">
            <form onSubmit={handleCreateProject}>
              <CardHeader className="p-5 pb-3">
                <CardTitle className="text-base font-semibold">Create New Project</CardTitle>
                <CardDescription className="text-xs">Separate staging vs production environments</CardDescription>
              </CardHeader>
              <CardContent className="p-5 pt-2 flex gap-2 font-mono text-xs">
                <input
                  type="text"
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  placeholder="e.g. Staging Environment"
                  className="flex-1 px-3 py-2 rounded-lg border border-border bg-white text-foreground focus:outline-none focus:ring-2 focus:ring-zinc-950"
                />
                <Button variant="outline" size="sm" type="submit" className="bg-white">
                  <Icon icon={PlusSignIcon} size={14} className="mr-1" /> Create
                </Button>
              </CardContent>
            </form>
          </Card>

          <Card className="bg-white border-border shadow-xs">
            <CardHeader className="p-5 pb-3">
              <CardTitle className="text-base font-semibold">End-Customer Tenants (/v1/tenants)</CardTitle>
              <CardDescription className="text-xs">
                Isolate noisy-neighbor customer rate limits and route events via <code>tenant_id</code>
              </CardDescription>
            </CardHeader>
            <CardContent className="p-5 pt-2 space-y-4 font-mono text-xs">
              <form onSubmit={handleCreateTenant} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={tenantExternalId}
                  onChange={(e) => setTenantExternalId(e.target.value)}
                  placeholder="External ID (e.g. cust_acme)"
                  className="px-3 py-2 rounded-lg border border-border bg-white"
                  required
                />
                <input
                  type="text"
                  value={tenantName}
                  onChange={(e) => setTenantName(e.target.value)}
                  placeholder="Customer Name"
                  className="px-3 py-2 rounded-lg border border-border bg-white"
                  required
                />
                <Button variant="glow" size="sm" type="submit">
                  Add Tenant
                </Button>
              </form>

              <div className="divide-y divide-border/70 border border-border rounded-xl overflow-hidden">
                {tenants.length === 0 ? (
                  <div className="p-4 text-center text-muted-foreground">No tenants configured yet.</div>
                ) : (
                  tenants.map((t) => (
                    <div key={t.id} className="p-3 flex items-center justify-between gap-2 bg-white">
                      <div>
                        <strong className="text-zinc-950">{t.name}</strong>{' '}
                        <span className="text-zinc-500">({t.externalId})</span>
                        <div className="text-[11px] text-muted-foreground">
                          Rate: {t.rateLimit} req/s · Concurrency: {t.concurrencyLimit}
                        </div>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 px-2 text-red-600 bg-white"
                        onClick={async () => {
                          await apiClient.deleteTenant(t.id);
                          await loadTabData();
                        }}
                      >
                        <Icon icon={Delete02Icon} size={13} />
                      </Button>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'team' && (
        <Card className="bg-white border-border shadow-xs">
          <CardHeader className="p-5 pb-3">
            <CardTitle className="text-base font-semibold">Team Members &amp; Invitations</CardTitle>
            <CardDescription className="text-xs">
              Role-based access control for <strong>{organization?.name}</strong>
            </CardDescription>
          </CardHeader>
          <CardContent className="p-5 space-y-5 font-mono text-xs">
            <form onSubmit={handleInviteMember} className="flex flex-col sm:flex-row gap-2">
              <input
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="teammate@company.com"
                className="flex-1 px-3 py-2 rounded-lg border border-border bg-white"
                required
              />
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value)}
                className="px-3 py-2 rounded-lg border border-border bg-white"
              >
                <option value="admin">Admin</option>
                <option value="member">Member</option>
                <option value="viewer">Viewer</option>
              </select>
              <Button variant="glow" size="sm" type="submit">
                Invite Member
              </Button>
            </form>

            {teamNotice && (
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
                {teamNotice}
              </div>
            )}

            <div className="divide-y divide-border/70 border border-border rounded-xl overflow-hidden">
              {members.map((m) => (
                <div key={m.id} className="p-3.5 flex items-center justify-between gap-2 bg-white">
                  <div>
                    <strong className="text-zinc-950">{m.user.name}</strong>
                    <div className="text-[11px] text-muted-foreground">{m.user.email}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    {m.role.toLowerCase() === 'owner' ? (
                      <Badge variant="pill" className="text-[10px] uppercase">
                        {m.role}
                      </Badge>
                    ) : (
                      <select
                        aria-label={`Role for ${m.user.email}`}
                        value={m.role.toLowerCase()}
                        onChange={(e) => handleRoleChange(m.id, e.target.value)}
                        className="px-2 py-1 rounded-md border border-border bg-white text-[11px] uppercase cursor-pointer"
                      >
                        <option value="admin">admin</option>
                        <option value="member">member</option>
                        <option value="viewer">viewer</option>
                      </select>
                    )}
                    {m.role.toLowerCase() !== 'owner' && organization && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 px-2 text-red-600 bg-white"
                        onClick={async () => {
                          await apiClient.removeMember(organization.id, m.id);
                          await loadTabData();
                        }}
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {tab === 'audit' && (
        <Card className="bg-white border-border shadow-xs">
          <CardHeader className="p-5 pb-3">
            <CardTitle className="text-base font-semibold">Security Audit Trail</CardTitle>
            <CardDescription className="text-xs">Immutable organization security &amp; resource events</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-secondary/40 border-b border-border text-zinc-600 text-[11px] uppercase">
                  <tr>
                    <th className="py-3 px-4">Action</th>
                    <th className="py-3 px-4">Resource</th>
                    <th className="py-3 px-4">Actor</th>
                    <th className="py-3 px-4">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {auditLogs.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-muted-foreground">
                        No audit log events recorded yet.
                      </td>
                    </tr>
                  ) : (
                    auditLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="py-3 px-4 font-semibold text-zinc-950">{log.action}</td>
                        <td className="py-3 px-4 text-zinc-700">
                          {log.resourceType} {log.resourceId ? `(${log.resourceId.slice(0, 8)}...)` : ''}
                        </td>
                        <td className="py-3 px-4 text-zinc-600">{log.user?.email || 'API Key / System'}</td>
                        <td className="py-3 px-4 text-muted-foreground">
                          {new Date(log.createdAt).toLocaleString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {tab === 'billing' && (
        <Card className="bg-white border-border shadow-xs">
          <CardHeader className="p-5 pb-3">
            <CardTitle className="text-base font-semibold">Plan &amp; Monthly Quota Usage</CardTitle>
            <CardDescription className="text-xs">
              Metering period: <strong>{billing?.periodMonth || 'Current month'}</strong>
            </CardDescription>
          </CardHeader>
          <CardContent className="p-5 space-y-4 font-mono text-xs">
            {billing ? (
              <>
                <div className="p-4 rounded-xl border border-border bg-secondary/30 flex items-center justify-between">
                  <div>
                    <strong className="text-base text-zinc-950">{billing.plan.name} Plan</strong>
                    <p className="text-muted-foreground mt-0.5">{billing.plan.description}</p>
                  </div>
                  <Badge variant="success" className="uppercase text-[10px]">
                    {billing.billingStatus}
                  </Badge>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-3.5 rounded-xl border border-border bg-white">
                    <span className="text-zinc-500 block">MONTHLY DELIVERIES</span>
                    <strong className="text-lg text-zinc-950">
                      {billing.usage.deliveriesSent.toLocaleString()}
                    </strong>
                    <span className="text-zinc-500 ml-1">
                      / {billing.usage.monthlyDeliveryLimit?.toLocaleString() || 'Unlimited'}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-xl border border-border bg-white">
                    <span className="text-zinc-500 block">DESTINATIONS</span>
                    <strong className="text-lg text-zinc-950">{billing.usage.destinationsCount}</strong>
                    <span className="text-zinc-500 ml-1">
                      / {billing.usage.maxDestinationsLimit ?? 'Unlimited'}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2">
                  {billing.plan.id === 'developer' && (
                    <Button variant="glow" size="sm" onClick={handleCheckout}>
                      Upgrade to Scale ($49/mo)
                    </Button>
                  )}
                  {billing.hasStripeCustomer && (
                    <Button variant="outline" size="sm" onClick={handlePortal} className="bg-white">
                      Manage Stripe Billing Portal
                    </Button>
                  )}
                  {!billing.stripeConfigured && (
                    <span className="text-[11px] text-muted-foreground">
                      Configure <code>STRIPE_SECRET_KEY</code> and <code>STRIPE_SCALE_PRICE_ID</code> to enable hosted checkout.
                    </span>
                  )}
                </div>
              </>
            ) : (
              <div className="text-muted-foreground">Loading billing summary...</div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
