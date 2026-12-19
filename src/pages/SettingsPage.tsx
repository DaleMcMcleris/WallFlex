import React, { useState } from 'react';
import { toast } from 'sonner';
import { Database, Megaphone, Plus, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react';
import { useDb } from '@/contexts/DbContext';
import { useAuth } from '@/contexts/AuthContext';
import {
  addUserAccount,
  clearDemoOperationalData,
  createAnnouncement,
  resetDemoDatabase,
  updateSchoolSettings,
  updateUserRole,
} from '@/lib/db/store';
import { formatDateTime, ROLE_LABELS } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageHeader, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableWrapper } from '@/components/ui/table';
import type { AppRole } from '@/types/database';

export function SettingsPage() {
  const { db, school } = useDb();
  const { user, mode } = useAuth();

  const [sName, setSName] = useState(school.name);
  const [sAddr, setSAddr] = useState(school.address ?? '');
  const [sCity, setSCity] = useState(school.city ?? '');
  const [sPhone, setSPhone] = useState(school.phone ?? '');
  const [sEmail, setSEmail] = useState(school.email ?? '');
  const [sAdmPrefix, setSAdmPrefix] = useState(school.admission_prefix);
  const [sRcpPrefix, setSRcpPrefix] = useState(school.receipt_prefix);

  const [uName, setUName] = useState('');
  const [uEmail, setUEmail] = useState('');
  const [uRole, setURole] = useState<AppRole>('teacher');

  const [aTitle, setATitle] = useState('');
  const [aBody, setABody] = useState('');

  return (
    <div>
      <PageHeader
        title="School Settings & Administration"
        description="Configure school identity, user accounts & roles, announcements, audit logs, and backend database connection"
      />

      <Tabs defaultValue="school">
        <TabsList>
          <TabsTrigger value="school">School Profile</TabsTrigger>
          <TabsTrigger value="users">Users &amp; Roles</TabsTrigger>
          <TabsTrigger value="announcements">Announcements</TabsTrigger>
          <TabsTrigger value="audit">Audit Log ({db.audit_logs.length})</TabsTrigger>
          <TabsTrigger value="backend">Backend &amp; Demo Data</TabsTrigger>
        </TabsList>

        <TabsContent value="school">
          <Card className="max-w-2xl">
            <CardHeader>
              <CardTitle>School Identity &amp; Receipt Branding</CardTitle>
              <CardDescription>Displayed on official PDF receipts, fee statements, class registers &amp; report cards</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1 sm:col-span-2"><Label>School Name</Label><Input value={sName} onChange={(e) => setSName(e.target.value)} /></div>
                <div className="space-y-1"><Label>Address</Label><Input value={sAddr} onChange={(e) => setSAddr(e.target.value)} /></div>
                <div className="space-y-1"><Label>City</Label><Input value={sCity} onChange={(e) => setSCity(e.target.value)} /></div>
                <div className="space-y-1"><Label>Phone</Label><Input value={sPhone} onChange={(e) => setSPhone(e.target.value)} /></div>
                <div className="space-y-1"><Label>Email</Label><Input value={sEmail} onChange={(e) => setSEmail(e.target.value)} /></div>
                <div className="space-y-1"><Label>Admission No. Prefix</Label><Input value={sAdmPrefix} onChange={(e) => setSAdmPrefix(e.target.value)} /></div>
                <div className="space-y-1"><Label>Receipt No. Prefix</Label><Input value={sRcpPrefix} onChange={(e) => setSRcpPrefix(e.target.value)} /></div>
              </div>
              <Button onClick={() => {
                if (!user) return;
                updateSchoolSettings(user, { name: sName, address: sAddr, city: sCity, phone: sPhone, email: sEmail, admission_prefix: sAdmPrefix, receipt_prefix: sRcpPrefix });
                toast.success('School settings saved');
              }}>Save Changes</Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="users" className="space-y-4">
          <Card>
            <CardHeader><CardTitle>Add Staff / Parent Account</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <Input placeholder="Full name" value={uName} onChange={(e) => setUName(e.target.value)} />
              <Input placeholder="Email address" type="email" value={uEmail} onChange={(e) => setUEmail(e.target.value)} />
              <Select value={uRole} onChange={(e) => setURole(e.target.value as AppRole)}>
                {Object.entries(ROLE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </Select>
              <Button onClick={() => {
                if (!user || !uName || !uEmail) return;
                try {
                  addUserAccount(user, { full_name: uName, email: uEmail, role: uRole });
                  toast.success('Account created'); setUName(''); setUEmail('');
                } catch (e) { toast.error((e as Error).message); }
              }}><Plus className="h-3.5 w-3.5" /> Add User</Button>
            </CardContent>
          </Card>

          <Card>
            <TableWrapper>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead className="text-right">Change Role</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {db.profiles.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-medium text-slate-900">{p.full_name}</TableCell>
                      <TableCell className="text-xs text-slate-500">{p.email}</TableCell>
                      <TableCell><Badge variant="blue">{ROLE_LABELS[p.roles[0]]}</Badge></TableCell>
                      <TableCell className="text-right">
                        <Select
                          className="w-48 ml-auto"
                          value={p.roles[0]}
                          onChange={(e) => {
                            if (!user) return;
                            updateUserRole(user, p.id, [e.target.value as AppRole]);
                            toast.success(`Updated role for ${p.full_name}`);
                          }}
                        >
                          {Object.entries(ROLE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                        </Select>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableWrapper>
          </Card>
        </TabsContent>

        <TabsContent value="announcements" className="space-y-4">
          <Card className="max-w-2xl">
            <CardHeader><CardTitle className="flex items-center gap-2"><Megaphone className="h-4 w-4 text-blue-600" /> Publish Announcement</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <Input placeholder="Announcement title..." value={aTitle} onChange={(e) => setATitle(e.target.value)} />
              <Textarea placeholder="Message body..." value={aBody} onChange={(e) => setABody(e.target.value)} />
              <Button onClick={() => {
                if (!user || !aTitle || !aBody) return;
                createAnnouncement(user, { title: aTitle, body: aBody, audience: ['school_admin', 'school_head', 'bursar', 'teacher', 'parent'], is_pinned: false });
                toast.success('Announcement published'); setATitle(''); setABody('');
              }}>Publish</Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="audit">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-blue-600" /> Immutable Audit Log</CardTitle>
              <CardDescription>Tracks registrations, payments, credit notes, marks, role changes &amp; system events</CardDescription>
            </CardHeader>
            <TableWrapper>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Timestamp</TableHead>
                    <TableHead>Actor</TableHead>
                    <TableHead>Action</TableHead>
                    <TableHead>Summary</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {db.audit_logs.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell className="text-xs text-slate-500 whitespace-nowrap">{formatDateTime(log.created_at)}</TableCell>
                      <TableCell className="text-xs font-medium">{log.actor_name}</TableCell>
                      <TableCell><Badge variant="default" className="font-mono text-[10px]">{log.action}</Badge></TableCell>
                      <TableCell className="text-xs text-slate-700">{log.summary}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableWrapper>
          </Card>
        </TabsContent>

        <TabsContent value="backend">
          <Card className="max-w-2xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Database className="h-4 w-4 text-blue-600" /> Backend Database &amp; Demo Data</CardTitle>
              <CardDescription>
                Current mode: <strong>{mode === 'supabase' ? 'Connected to Supabase PostgreSQL' : 'Local Demo Database (localStorage)'}</strong>
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-xs text-slate-600">
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 space-y-1.5">
                <div className="font-semibold text-slate-900">Connect Live Supabase PostgreSQL Backend</div>
                <p>1. Run the SQL migrations in <code className="font-mono">supabase/migrations/001–003.sql</code> inside your Supabase SQL Editor.</p>
                <p>2. Copy <code className="font-mono">.env.example</code> to <code className="font-mono">.env</code> and set <code className="font-mono">VITE_SUPABASE_URL</code> and <code className="font-mono">VITE_SUPABASE_ANON_KEY</code>.</p>
                <p>3. Restart <code className="font-mono">npm run dev</code>.</p>
              </div>
              <div className="flex flex-wrap gap-2 pt-2">
                <Button variant="outline" size="sm" onClick={() => { resetDemoDatabase(); toast.success('Demo database restored to initial sample records'); }}>
                  <RefreshCw className="h-3.5 w-3.5" /> Reset Demo Seed Data
                </Button>
                <Button variant="destructive" size="sm" onClick={() => {
                  if (!user) return;
                  if (window.confirm('Remove all sample learners, invoices, payments, receipts and attendance records?')) {
                    clearDemoOperationalData(user);
                    toast.success('All demo operational records cleared');
                  }
                }}>
                  <Trash2 className="h-3.5 w-3.5" /> Clear Demo Data
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
