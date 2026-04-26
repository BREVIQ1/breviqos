import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Mail, Shield, Clock, FolderKanban } from 'lucide-react';
import client from '../../api/client';
import Badge from '../../components/ui/Badge';
import { PageLoader } from '../../components/ui/LoadingSpinner';

const ROLE_VARIANTS = {
  PARTNER: 'accent',
  PROJECT_MANAGER: 'info',
  CONSULTANT: 'success',
  FINANCE_ADMIN: 'warning',
  CLIENT: 'default',
};

const getUser = (id) => client.get(`/users/${id}`);

export default function PersonDetailPage() {
  const { id } = useParams();

  const { data: person, isLoading } = useQuery({
    queryKey: ['user', id],
    queryFn: () => getUser(id),
    select: (res) => res.data?.data?.user,
  });

  if (isLoading) return <PageLoader />;
  if (!person) return <div className="p-6 text-text-muted">User not found.</div>;

  const fullName = person.first_name
    ? `${person.first_name} ${person.last_name || ''}`.trim()
    : person.email;

  return (
    <div className="p-6 space-y-6 max-w-3xl">
      <Link
        to="/people"
        className="flex items-center gap-1.5 text-sm text-text-muted hover:text-text-primary transition-colors"
      >
        <ArrowLeft size={14} /> Back to People
      </Link>

      <div className="bg-surface border border-border rounded-xl p-6">
        <div className="flex items-start gap-5">
          <div className="w-16 h-16 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0">
            <span className="text-2xl font-bold text-accent">
              {(person.first_name || person.email || 'U')[0].toUpperCase()}
            </span>
          </div>
          <div className="flex-1">
            <h1 className="font-display font-bold text-2xl text-text-primary">{fullName}</h1>
            {person.title && <p className="text-text-muted text-sm mt-0.5">{person.title}</p>}
            <div className="flex flex-wrap items-center gap-3 mt-3">
              <Badge variant={ROLE_VARIANTS[person.role] || 'default'}>
                <Shield size={10} className="mr-1" />
                {person.role?.replace('_', ' ')}
              </Badge>
              {person.department && <Badge variant="default">{person.department}</Badge>}
            </div>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-border pt-6">
          <div className="flex items-start gap-3">
            <Mail size={15} className="text-text-muted mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-xs text-text-muted">Email</p>
              <p className="text-sm text-text-primary">{person.email}</p>
            </div>
          </div>
          {person.phone && (
            <div className="flex items-start gap-3">
              <Shield size={15} className="text-text-muted mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs text-text-muted">Phone</p>
                <p className="text-sm text-text-primary">{person.phone}</p>
              </div>
            </div>
          )}
          {(person.created_at || person.joinedAt) && (
            <div className="flex items-start gap-3">
              <Clock size={15} className="text-text-muted mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs text-text-muted">Joined</p>
                <p className="text-sm text-text-primary">{new Date(person.created_at || person.joinedAt).toLocaleDateString()}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Projects */}
      {person.projects && person.projects.length > 0 && (
        <div className="bg-surface border border-border rounded-xl p-5">
          <h2 className="font-semibold text-text-primary mb-4 flex items-center gap-2">
            <FolderKanban size={15} className="text-accent" />
            Projects ({person.projects.length})
          </h2>
          <div className="space-y-2">
            {person.projects.map((proj) => (
              <Link
                key={proj.id}
                to={`/projects/${proj.id}`}
                className="flex items-center justify-between px-4 py-3 bg-surface-2 rounded-lg hover:bg-border transition-colors"
              >
                <span className="text-sm text-text-primary">{proj.name}</span>
                <Badge variant={{ ACTIVE: 'success', PLANNING: 'info', ON_HOLD: 'warning' }[proj.status] || 'default'}>
                  {proj.status}
                </Badge>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
