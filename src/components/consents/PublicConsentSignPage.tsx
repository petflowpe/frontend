import { useEffect, useState } from 'react';
import { CheckCircle2, FileText, ShieldCheck, AlertCircle } from 'lucide-react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { SignaturePad } from './SignaturePad';
import { API_BASE_URL } from '../../utils/api/config';

interface PublicConsentSignPageProps {
  token: string;
}

export function PublicConsentSignPage({ token }: PublicConsentSignPageProps) {
  const [consent, setConsent] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [signerName, setSignerName] = useState('');
  const [signerDoc, setSignerDoc] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [signatureData, setSignatureData] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [signedOk, setSignedOk] = useState(false);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res = await fetch(`${API_BASE_URL}/public/consents/${encodeURIComponent(token)}`, {
          headers: { Accept: 'application/json' },
        });
        const json = await res.json();
        if (!res.ok || !json.success) {
          setError(json.message || 'No se encontró el consentimiento.');
          return;
        }
        setConsent(json.data);
        setSignerName(json.data?.signer_name || json.data?.client?.razon_social || '');
        setSignerDoc(json.data?.signer_document || json.data?.client?.numero_documento || '');
        if (json.data?.status === 'signed') setSignedOk(true);
      } catch {
        setError('Error de conexión al cargar el documento.');
      } finally {
        setLoading(false);
      }
    })();
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accepted) {
      setError('Debes marcar la casilla de aceptación antes de firmar.');
      return;
    }
    if (!signerName.trim()) {
      setError('Ingresa tu nombre completo.');
      return;
    }
    if (!signatureData) {
      setError('Dibuja tu firma en el recuadro.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE_URL}/public/consents/${encodeURIComponent(token)}/sign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          signer_name: signerName.trim(),
          signer_document: signerDoc.trim() || undefined,
          signature_data: signatureData,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.message || 'No se pudo registrar tu firma.');
        return;
      }
      setConsent(json.data);
      setSignedOk(true);
    } catch {
      setError('Error de conexión al enviar la firma.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 py-8 px-4 flex justify-center">
      <div className="w-full max-w-2xl space-y-5">
        {loading ? (
          <Card className="p-8 text-center text-muted-foreground">Cargando consentimiento...</Card>
        ) : !consent ? (
          <Card className="p-8 text-center space-y-2">
            <AlertCircle className="w-10 h-10 text-destructive mx-auto" />
            <h2 className="font-semibold text-lg">Enlace no disponible</h2>
            <p className="text-sm text-muted-foreground">{error}</p>
          </Card>
        ) : (
          <Card className="p-6 sm:p-8 space-y-6 shadow-md">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                  {consent.company?.nombre_comercial || consent.company?.razon_social || 'SmartPet'}
                </p>
                <h1 className="text-xl font-bold flex items-center gap-2 mt-1">
                  <FileText className="w-5 h-5 text-blue-600" />
                  {consent.title}
                </h1>
              </div>
              <span className="font-mono text-xs font-semibold px-2.5 py-1 rounded bg-blue-50 text-blue-700 border border-blue-200">
                {consent.folio}
              </span>
            </div>

            <div className="rounded-xl border bg-muted/20 p-4 sm:p-5 text-sm whitespace-pre-wrap leading-relaxed">
              {consent.rendered_content}
            </div>

            {signedOk || consent.status === 'signed' ? (
              <div className="rounded-xl border border-emerald-300 bg-emerald-50/70 p-5 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                <h2 className="font-bold text-emerald-800">Consentimiento firmado correctamente</h2>
                <p className="text-xs text-emerald-700">
                  Firmado por <strong>{consent.signer_name}</strong>
                  {consent.signed_at ? ` el ${new Date(consent.signed_at).toLocaleString('es-PE')}` : ''}. Ya puedes cerrar esta ventana.
                </p>
                {consent.signature_data && (
                  <img
                    src={consent.signature_data}
                    alt="Firma"
                    className="max-h-24 mx-auto rounded border bg-white p-2"
                  />
                )}
              </div>
            ) : consent.status === 'revoked' ? (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-800">
                Este documento fue anulado por la clínica.
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive">
                    {error}
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
                  <div className="space-y-1">
                    <Label>Nombre completo *</Label>
                    <Input value={signerName} onChange={(e) => setSignerName(e.target.value)} required />
                  </div>
                  <div className="space-y-1">
                    <Label>DNI / Documento</Label>
                    <Input value={signerDoc} onChange={(e) => setSignerDoc(e.target.value)} />
                  </div>
                </div>

                <SignaturePad onChange={setSignatureData} />

                <label className="flex items-start gap-2.5 text-xs text-muted-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={accepted}
                    onChange={(e) => setAccepted(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-blue-600"
                  />
                  <span>
                    He leído y comprendido el contenido completo de este consentimiento informado y autorizo el procedimiento descrito mediante mi firma digital.
                  </span>
                </label>

                <Button type="submit" className="w-full" disabled={submitting}>
                  <ShieldCheck className="w-4 h-4 mr-2" />
                  {submitting ? 'Registrando firma...' : 'Firmar y aceptar consentimiento'}
                </Button>
              </form>
            )}
          </Card>
        )}
      </div>
    </div>
  );
}
