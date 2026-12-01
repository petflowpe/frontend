import { useState, useEffect, useCallback } from 'react';
import {
  FileText,
  Plus,
  PenTool,
  Copy,
  MessageCircle,
  Printer,
  CheckCircle2,
  Clock,
  XCircle,
} from 'lucide-react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../ui/dialog';
import { toast } from 'sonner';
import { apiClient } from '../../utils/api/client';
import { API } from '../../utils/api/endpoints';
import { SignaturePad } from './SignaturePad';
import type { ConsentTemplateItem } from '../settings/ConsentsSettings';

export interface SignedConsentItem {
  id: number;
  folio: string;
  public_token: string;
  title: string;
  procedure_name: string | null;
  professional_name: string | null;
  rendered_content: string;
  status: 'pending' | 'signed' | 'revoked';
  signer_name: string | null;
  signer_document: string | null;
  signature_data: string | null;
  signed_at: string | null;
  signed_ip: string | null;
  signed_channel: 'in_person' | 'remote_link' | null;
  created_at: string;
  client?: { id: number; razon_social?: string; numero_documento?: string; telefono?: string };
  pet?: { id: number; name?: string; species?: string; breed?: string };
}

interface EntityConsentsSectionProps {
  clientId?: number | string | null;
  petId?: number | string | null;
  clientName?: string;
  clientPhone?: string;
  petName?: string;
  companyId?: number | null;
}

export function EntityConsentsSection({
  clientId,
  petId,
  clientName = '',
  clientPhone = '',
  petName = '',
  companyId,
}: EntityConsentsSectionProps) {
  const numClientId = clientId ? Number(clientId) : 0;
  const numPetId = petId ? Number(petId) : 0;

  const [consents, setConsents] = useState<SignedConsentItem[]>([]);
  const [templates, setTemplates] = useState<ConsentTemplateItem[]>([]);
  const [loading, setLoading] = useState(false);

  // Modal emitir
  const [issueOpen, setIssueOpen] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState<number>(0);
  const [procedureName, setProcedureName] = useState('');
  const [professionalName, setProfessionalName] = useState('');
  const [issuing, setIssuing] = useState(false);

  // Modal firma presencial
  const [signingConsent, setSigningConsent] = useState<SignedConsentItem | null>(null);
  const [signerName, setSignerName] = useState('');
  const [signerDoc, setSignerDoc] = useState('');
  const [signatureData, setSignatureData] = useState('');
  const [signingBusy, setSigningBusy] = useState(false);

  // Modal ver documento
  const [viewingConsent, setViewingConsent] = useState<SignedConsentItem | null>(null);

  const loadData = useCallback(async () => {
    if (!numClientId && !numPetId) return;
    setLoading(true);
    try {
      const params: Record<string, string | number> = {};
      if (numClientId) params.client_id = numClientId;
      if (numPetId) params.pet_id = numPetId;
      if (companyId) params.company_id = companyId;

      const [cRes, tRes] = await Promise.all([
        apiClient.get<{ data?: SignedConsentItem[] }>(API.consents.list, params),
        apiClient.get<{ data?: ConsentTemplateItem[] }>(API.consents.templates, {
          only_active: 1,
          ...(companyId ? { company_id: companyId } : {}),
        }),
      ]);
      setConsents(Array.isArray(cRes) ? cRes : cRes?.data ?? []);
      const tplList = Array.isArray(tRes) ? tRes : tRes?.data ?? [];
      setTemplates(tplList);
      if (tplList.length > 0 && !selectedTemplateId) {
        setSelectedTemplateId(tplList[0].id);
      }
    } catch {
      /* silencioso */
    } finally {
      setLoading(false);
    }
  }, [numClientId, numPetId, companyId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const buildPublicLink = (token: string) => `${window.location.origin}/?consent_token=${token}`;

  const handleCopyLink = (consent: SignedConsentItem) => {
    const url = buildPublicLink(consent.public_token);
    navigator.clipboard.writeText(url);
    toast.success('Enlace de firma copiado al portapapeles');
  };

  const handleSendWhatsApp = (consent: SignedConsentItem) => {
    const url = buildPublicLink(consent.public_token);
    const phone = (clientPhone || consent.client?.telefono || '').replace(/\D/g, '');
    const text = `Hola ${clientName || consent.client?.razon_social || ''}, por favor revisa y firma el consentimiento «${consent.title}» (${consent.folio}) para ${petName || consent.pet?.name || 'tu mascota'} aquí: ${url}`;
    const waUrl = phone ? `https://wa.me/${phone.startsWith('51') ? phone : `51${phone}`}?text=${encodeURIComponent(text)}` : `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const handleIssue = async (openSignAfter = false) => {
    if (!selectedTemplateId || !numClientId) {
      toast.error('Selecciona una plantilla');
      return;
    }
    setIssuing(true);
    try {
      const res = await apiClient.post<{ data?: SignedConsentItem; message?: string }>(API.consents.issue, {
        company_id: companyId || undefined,
        consent_template_id: selectedTemplateId,
        client_id: numClientId,
        pet_id: numPetId || undefined,
        procedure_name: procedureName.trim() || undefined,
        professional_name: professionalName.trim() || undefined,
      });
      const created = res?.data;
      toast.success(res?.message || 'Consentimiento emitido');
      setIssueOpen(false);
      setProcedureName('');
      await loadData();
      if (openSignAfter && created) {
        setSignerName(created.signer_name || clientName || '');
        setSignerDoc(created.signer_document || '');
        setSignatureData('');
        setSigningConsent(created);
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudo emitir el consentimiento');
    } finally {
      setIssuing(false);
    }
  };

  const handleSignInPerson = async () => {
    if (!signingConsent) return;
    if (!signerName.trim()) {
      toast.error('Ingresa el nombre de quien firma');
      return;
    }
    if (!signatureData) {
      toast.error('Dibuja la firma en el recuadro');
      return;
    }
    setSigningBusy(true);
    try {
      await apiClient.post(API.consents.signInPerson(signingConsent.id), {
        signer_name: signerName.trim(),
        signer_document: signerDoc.trim() || undefined,
        signature_data: signatureData,
      });
      toast.success('Consentimiento firmado y archivado');
      setSigningConsent(null);
      await loadData();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudo guardar la firma');
    } finally {
      setSigningBusy(false);
    }
  };

  const handlePrintPdf = (consent: SignedConsentItem) => {
    const win = window.open('', '_blank', 'width=840,height=920');
    if (!win) return;
    const signedDate = consent.signed_at ? new Date(consent.signed_at).toLocaleString('es-PE') : 'Pendiente de firma';
    win.document.write(`
      <html>
        <head>
          <title>${consent.folio} - ${consent.title}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 36px; color: #0f172a; line-height: 1.6; }
            .header { border-bottom: 2px solid #1e40af; padding-bottom: 12px; margin-bottom: 20px; display: flex; justify-content: space-between; }
            .folio { font-family: monospace; font-weight: bold; color: #1e40af; }
            .content { white-space: pre-wrap; font-size: 14px; margin: 20px 0; }
            .sig-box { margin-top: 32px; border-top: 1px solid #cbd5e1; padding-top: 16px; }
            .sig-img { max-height: 110px; border: 1px solid #e2e8f0; border-radius: 8px; padding: 6px; background: #fff; }
            .meta { font-size: 11px; color: #64748b; margin-top: 12px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <h2 style="margin:0;">${consent.title}</h2>
              <div style="font-size:12px;color:#475569;">Cliente: ${consent.client?.razon_social || clientName || '—'} · Mascota: ${consent.pet?.name || petName || '—'}</div>
            </div>
            <div class="folio">${consent.folio}</div>
          </div>
          <div class="content">${consent.rendered_content.replace(/</g, '&lt;')}</div>
          <div class="sig-box">
            ${
              consent.signature_data
                ? `<p style="margin:0 0 8px 0;font-weight:bold;">Firma del propietario / responsable:</p>
                   <img class="sig-img" src="${consent.signature_data}" />
                   <p style="margin:8px 0 0 0;"><strong>${consent.signer_name || ''}</strong> ${consent.signer_document ? `· Doc: ${consent.signer_document}` : ''}</p>
                   <div class="meta">Firmado el: ${signedDate} · Canal: ${consent.signed_channel === 'remote_link' ? 'Enlace remoto (móvil)' : 'Firma presencial'} · IP: ${consent.signed_ip || '—'}</div>`
                : `<p style="color:#b45309;font-weight:bold;">Estado: Pendiente de firma</p>`
            }
          </div>
          <script>window.onload = () => window.print();</script>
        </body>
      </html>
    `);
    win.document.close();
  };

  if (!numClientId && !numPetId) return null;

  const selectedTemplate = templates.find((t) => t.id === selectedTemplateId);

  return (
    <Card className="p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-blue-600" />
          <h4 className="font-semibold text-sm">Consentimientos Informados</h4>
          <Badge variant="secondary" className="text-xs">
            {consents.length}
          </Badge>
        </div>
        {numClientId > 0 && (
          <Button size="sm" variant="outline" onClick={() => setIssueOpen(true)} className="h-8 text-xs gap-1.5">
            <Plus className="w-3.5 h-3.5" />
            Emitir consentimiento
          </Button>
        )}
      </div>

      {loading ? (
        <p className="text-xs text-muted-foreground">Cargando consentimientos...</p>
      ) : consents.length === 0 ? (
        <p className="text-xs text-muted-foreground">No hay consentimientos emitidos todavía.</p>
      ) : (
        <div className="space-y-2">
          {consents.map((c) => (
            <div
              key={c.id}
              className="rounded-lg border border-border/60 p-3 flex flex-wrap items-center justify-between gap-2 bg-muted/15"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-primary">{c.folio}</span>
                  <span className="text-sm font-medium truncate">{c.title}</span>
                  {c.status === 'signed' ? (
                    <Badge variant="outline" className="text-[11px] bg-emerald-500/10 text-emerald-700 border-emerald-500/40">
                      <CheckCircle2 className="w-3 h-3 mr-1" />
                      Firmado
                    </Badge>
                  ) : c.status === 'revoked' ? (
                    <Badge variant="secondary" className="text-[11px]">
                      <XCircle className="w-3 h-3 mr-1" />
                      Anulado
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-[11px] bg-amber-500/10 text-amber-700 border-amber-500/40">
                      <Clock className="w-3 h-3 mr-1" />
                      Pendiente de firma
                    </Badge>
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {c.signed_at
                    ? `Firmado por ${c.signer_name || 'Cliente'} el ${new Date(c.signed_at).toLocaleString('es-PE')}`
                    : `Emitido el ${new Date(c.created_at).toLocaleDateString('es-PE')}`}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {c.status === 'pending' && (
                  <>
                    <Button
                      size="sm"
                      className="h-7 text-xs gap-1"
                      onClick={() => {
                        setSignerName(c.signer_name || clientName || '');
                        setSignerDoc(c.signer_document || '');
                        setSignatureData('');
                        setSigningConsent(c);
                      }}
                    >
                      <PenTool className="w-3 h-3" />
                      Firmar aquí
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs gap-1"
                      onClick={() => handleSendWhatsApp(c)}
                      title="Enviar enlace de firma por WhatsApp"
                    >
                      <MessageCircle className="w-3 h-3 text-emerald-600" />
                      WhatsApp
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs"
                      onClick={() => handleCopyLink(c)}
                      title="Copiar enlace de firma"
                    >
                      <Copy className="w-3 h-3" />
                    </Button>
                  </>
                )}
                <Button size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={() => setViewingConsent(c)}>
                  Ver
                </Button>
                <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => handlePrintPdf(c)} title="Imprimir / PDF">
                  <Printer className="w-3 h-3" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Emitir Consentimiento */}
      <Dialog open={issueOpen} onOpenChange={setIssueOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Emitir Consentimiento Informado</DialogTitle>
            <DialogDescription>
              El documento se llenará automáticamente con los datos actuales y quedará congelado con folio único.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Plantilla *</Label>
              <select
                value={selectedTemplateId}
                onChange={(e) => setSelectedTemplateId(Number(e.target.value))}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label>
                Procedimiento / Servicio {selectedTemplate?.requires_procedure ? '*' : '(opcional)'}
              </Label>
              <Input
                value={procedureName}
                onChange={(e) => setProcedureName(e.target.value)}
                placeholder="Ej. Baño medicado, Corte completo, Sedación..."
              />
            </div>
            <div className="space-y-1.5">
              <Label>Profesional a cargo (opcional)</Label>
              <Input
                value={professionalName}
                onChange={(e) => setProfessionalName(e.target.value)}
                placeholder="Por defecto usa el usuario actual"
              />
            </div>
          </div>
          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setIssueOpen(false)} disabled={issuing}>
              Cancelar
            </Button>
            <Button variant="outline" onClick={() => handleIssue(false)} disabled={issuing}>
              Emitir (enviar enlace)
            </Button>
            <Button onClick={() => handleIssue(true)} disabled={issuing}>
              <PenTool className="w-4 h-4 mr-1.5" />
              Emitir y firmar ahora
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal Firma Presencial */}
      <Dialog open={Boolean(signingConsent)} onOpenChange={(o) => !o && setSigningConsent(null)}>
        <DialogContent
          className="flex flex-col p-0 overflow-hidden"
          style={{ width: '96vw', maxWidth: '720px', maxHeight: '92vh' }}
        >
          <DialogHeader className="px-6 py-4 border-b shrink-0">
            <DialogTitle>
              {signingConsent?.folio} · {signingConsent?.title}
            </DialogTitle>
            <DialogDescription>Firma presencial en dispositivo.</DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
            <div className="rounded-xl border bg-muted/20 p-4 text-sm whitespace-pre-wrap leading-relaxed max-h-56 overflow-y-auto">
              {signingConsent?.rendered_content}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
              <div className="space-y-1">
                <Label>Nombre de quien firma *</Label>
                <Input value={signerName} onChange={(e) => setSignerName(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>DNI / Documento</Label>
                <Input value={signerDoc} onChange={(e) => setSignerDoc(e.target.value)} />
              </div>
            </div>
            <SignaturePad onChange={setSignatureData} />
          </div>
          <div className="flex justify-end gap-2 px-6 py-4 border-t bg-muted/20 shrink-0">
            <Button variant="outline" onClick={() => setSigningConsent(null)} disabled={signingBusy}>
              Cancelar
            </Button>
            <Button onClick={handleSignInPerson} disabled={signingBusy}>
              {signingBusy ? 'Guardando...' : 'Confirmar y firmar'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal Ver Documento */}
      <Dialog open={Boolean(viewingConsent)} onOpenChange={(o) => !o && setViewingConsent(null)}>
        <DialogContent
          className="flex flex-col p-0 overflow-hidden"
          style={{ width: '96vw', maxWidth: '720px', maxHeight: '90vh' }}
        >
          <DialogHeader className="px-6 py-4 border-b shrink-0">
            <DialogTitle>
              {viewingConsent?.folio} · {viewingConsent?.title}
            </DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
            <p className="text-sm whitespace-pre-wrap leading-relaxed">{viewingConsent?.rendered_content}</p>
            {viewingConsent?.signature_data && (
              <div className="border-t pt-4 space-y-2">
                <p className="text-xs font-semibold text-muted-foreground">Firma registrada:</p>
                <img
                  src={viewingConsent.signature_data}
                  alt="Firma"
                  className="max-h-28 rounded-lg border bg-white p-2"
                />
                <p className="text-xs">
                  <strong>{viewingConsent.signer_name}</strong>
                  {viewingConsent.signer_document ? ` · Doc: ${viewingConsent.signer_document}` : ''}
                </p>
              </div>
            )}
          </div>
          <div className="flex justify-end gap-2 px-6 py-3 border-t shrink-0">
            {viewingConsent && (
              <Button variant="outline" onClick={() => handlePrintPdf(viewingConsent)}>
                <Printer className="w-4 h-4 mr-1.5" />
                Imprimir / PDF
              </Button>
            )}
            <Button onClick={() => setViewingConsent(null)}>Cerrar</Button>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
