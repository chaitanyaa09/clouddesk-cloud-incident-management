import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, Mail, Briefcase } from 'lucide-react';
import api from '../services/api';
import { Card, CardContent } from '../components/common/Card';
import { Avatar } from '../components/common/Avatar';
import { EmptyState } from '../components/common/EmptyState';
import { Modal } from '../components/common/Modal';
import { PriorityBadge, StatusBadge } from '../components/common/Badge';
import { Skeleton } from '../components/common/Skeleton';
import { formatRelativeTime } from '../utils/formatters';

export function TeamPage() {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedMember, setSelectedMember] = useState(null);
  const [memberDetail, setMemberDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    api
      .get('/team')
      .then((res) => setMembers(res.data.data || []))
      .catch((err) => setError(err.message || 'Failed to load team members.'))
      .finally(() => setLoading(false));
  }, []);

  const openMemberDetails = async (member) => {
    setSelectedMember(member);
    setMemberDetail(null);
    setDetailLoading(true);
    try {
      const res = await api.get(`/team/${member._id}`);
      setMemberDetail(res.data.data);
    } catch {
      setMemberDetail(null);
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-foreground">Engineering Team</h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          View team members and their currently assigned incidents
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-44 rounded-xl" />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-6 text-center text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
          {error}
        </div>
      ) : members.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No team members found"
          description="Registered users in your CloudDesk workspace will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {members.map((member) => (
            <Card
              key={member._id}
              onClick={() => openMemberDetails(member)}
              className="cursor-pointer hover:border-primary/50 transition-colors"
            >
              <CardContent className="p-5 space-y-4">
                <div className="flex items-start gap-3.5">
                  <Avatar name={member.name} color={member.avatarColor} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="truncate text-sm font-semibold text-foreground">
                        {member.name}
                      </h3>
                      <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium uppercase text-muted-foreground">
                        {member.role}
                      </span>
                    </div>
                    <p className="truncate text-xs text-muted-foreground mt-0.5">
                      {member.title || 'Cloud Engineer'}
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs text-muted-foreground">
                  <div className="flex items-center gap-2 truncate">
                    <Mail className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{member.email}</span>
                  </div>
                  <div className="flex items-center gap-2 truncate">
                    <Briefcase className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{member.department || 'Platform Engineering'}</span>
                  </div>
                </div>

                <div className="pt-3 border-t space-y-3">
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div>
                      <p className="text-base font-bold text-foreground tabular-nums">
                        {member.stats?.activeAssigned ?? 0}
                      </p>
                      <p className="text-[11px] text-muted-foreground">Active</p>
                    </div>
                    <div>
                      <p className="text-base font-bold text-foreground tabular-nums">
                        {member.stats?.resolvedAssigned ?? 0}
                      </p>
                      <p className="text-[11px] text-muted-foreground">Resolved</p>
                    </div>
                    <div>
                      <p className="text-base font-bold text-foreground tabular-nums">
                        {member.stats?.totalAssigned ?? 0}
                      </p>
                      <p className="text-[11px] text-muted-foreground">Total</p>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                      <span>Resolution progress</span>
                      <span className="tabular-nums">
                        {member.stats?.totalAssigned
                          ? `${Math.round(
                              ((member.stats?.resolvedAssigned || 0) / member.stats.totalAssigned) *
                                100
                            )}%`
                          : '—'}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all"
                        style={{
                          width: `${
                            member.stats?.totalAssigned
                              ? Math.round(
                                  ((member.stats?.resolvedAssigned || 0) /
                                    member.stats.totalAssigned) *
                                    100
                                )
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(selectedMember)}
        onClose={() => setSelectedMember(null)}
        title={selectedMember?.name || 'Team Member'}
        description={`${selectedMember?.title || 'Engineer'} · ${selectedMember?.department || ''}`}
        maxWidth="max-w-xl"
      >
        {detailLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-14 rounded-lg" />
            <Skeleton className="h-14 rounded-lg" />
          </div>
        ) : !memberDetail?.assignedIncidents?.length ? (
          <EmptyState
            title="No assigned incidents"
            description="This team member currently has no incidents assigned."
          />
        ) : (
          <div className="divide-y">
            {memberDetail.assignedIncidents.map((inc) => (
              <Link
                key={inc._id}
                to={`/incidents/${inc._id}`}
                onClick={() => setSelectedMember(null)}
                className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0 hover:bg-accent/40 -mx-2 px-2 rounded-lg transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-primary">
                      {inc.incidentKey}
                    </span>
                    <PriorityBadge priority={inc.priority} />
                  </div>
                  <p className="mt-1 truncate text-sm font-medium text-foreground">{inc.title}</p>
                  <p className="text-[11px] text-muted-foreground">
                    Updated {formatRelativeTime(inc.updatedAt)}
                  </p>
                </div>
                <StatusBadge status={inc.status} />
              </Link>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
