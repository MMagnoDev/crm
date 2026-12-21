'use client';
import { useEffect, useRef, useState } from 'react';
import { agencies } from '../../lib/operation.mjs';
import { brands, interests, ages, revenueBands } from '../../lib/capture.mjs';
import { ThemeToggle } from '../../components/theme-toggle';
import './capture.css';

export default function Capture() {
  const [params, set] = useState<URLSearchParams | null>(null);
  const [error, report] = useState('');
  const [busy, lock] = useState(false);
  const [sent, finish] = useState(false);
  const key = useRef('');
  const startedAt = useRef<number>(Date.now());

  useEffect(() => {
    set(new URLSearchParams(window.location.search));
    startedAt.current = Date.now();
  }, []);

  const brand = params?.get('agencia') || '';
  const agency = agencies[brands.indexOf(brand)];

  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || !agency) return;
    const data = new FormData(e.currentTarget);
    key.current ||= crypto.randomUUID();
    lock(true);
    report('');
    try {
      const payload = {
        name: String(data.get('name') || ''),
        phone: String(data.get('phone') || ''),
        company: String(data.get('company') || ''),
        instagram: String(data.get('instagram') || ''),
        segment: String(data.get('segment') || ''),
        age: String(data.get('age') || ''),
        product: String(data.get('product') || ''),
        message: String(data.get('message') || ''),
        revenueBand: String(data.get('revenueBand') || ''),
        website_url: String(data.get('website_url') || ''),
        brand,
        action: 'capture' as const,
        allowed: data.has('allowed'),
        campaign: (params?.get('utm_campaign') || '').slice(0, 120),
        requestId: key.current,
        startedAt: startedAt.current,
      };
      const res = await fetch('/api/capture', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await res.json();
      if (res.ok && result.ok) finish(true);
      else report(result.error || 'Confira os dados e tente novamente.');
    } catch {
      report('Não foi possível confirmar o envio. Tente novamente.');
    } finally {
      lock(false);
    }
  }

  return (
    <div className={'capture ' + brand}>
      <section>
        <div className="cap-brand">
          <strong>{agency || 'ComuniClean'}</strong>
          <div className="cap-actions">
            <small>Solicitação protegida</small>
            <ThemeToggle />
          </div>
        </div>
        {!params ? (
          <p>Carregando…</p>
        ) : !agency ? (
          <p>Abra o link da agência na aba Formulários do ComuniClean.</p>
        ) : sent ? (
          <div role="status">
            <h1>Pedido recebido!</h1>
            <p>A equipe da {agency} recebeu suas informações e entrará em contato pelo WhatsApp.</p>
            <button
              className="primary"
              onClick={() => {
                key.current = '';
                startedAt.current = Date.now();
                finish(false);
              }}
            >
              Enviar novo pedido
            </button>
          </div>
        ) : (
          <>
            <h1>Conte sobre seu projeto</h1>
            <p>Solicite um contato da {agency}. Os campos com * são obrigatórios.</p>
            <form onSubmit={send}>
              {/* Honeypot anti-bot field (hidden from real users and assistive tech) */}
              <div
                aria-hidden="true"
                style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, overflow: 'hidden' }}
              >
                <label>
                  Website
                  <input type="text" name="website_url" tabIndex={-1} autoComplete="off" />
                </label>
              </div>

              <h2>Seu contato</h2>
              <label>
                Seu nome *
                <input name="name" autoComplete="name" required minLength={2} maxLength={120} />
              </label>
              <div className="cap-pair">
                <label>
                  WhatsApp com DDD *
                  <input type="tel" name="phone" autoComplete="tel" required maxLength={22} placeholder="(11) 90000-0000" />
                </label>
                <label>
                  Empresa
                  <input name="company" autoComplete="organization" maxLength={120} />
                </label>
              </div>
              <h2>Sobre a empresa</h2>
              <div className="cap-pair">
                <label>
                  Instagram da empresa
                  <input name="instagram" maxLength={120} placeholder="@suaempresa" />
                </label>
                <label>
                  Segmento de atuação
                  <input name="segment" maxLength={120} placeholder="Ex. Arquitetura" />
                </label>
              </div>
              <label>
                Tempo de mercado
                <select name="age" defaultValue="">
                  <option value="">Selecione uma opção</option>
                  {ages.map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>
              <h2>Seu projeto</h2>
              <label>
                Qual serviço você procura? *
                <select name="product" required defaultValue="">
                  <option value="" disabled>
                    Selecione uma opção
                  </option>
                  {interests.map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>
              <label>
                Qual é o seu principal objetivo?
                <textarea
                  rows={3}
                  name="message"
                  maxLength={1500}
                  placeholder="O que você quer alcançar com o projeto?"
                />
              </label>
              <fieldset className="revenue">
                <legend>Faturamento bruto médio mensal *</legend>
                <p>Considere os últimos 12 meses ou o período desde a abertura. A faixa ajuda a equipe a entender o porte da empresa.</p>
                {revenueBands.map((v) => (
                  <label key={v}>
                    <input name="revenueBand" type="radio" required value={v} />
                    {v}
                  </label>
                ))}
              </fieldset>
              <label className="cap-check">
                <input type="checkbox" required name="allowed" />
                Autorizo a {agency} a entrar em contato pelo WhatsApp sobre este pedido. *
              </label>
              {error && <p role="alert">{error}</p>}
              <button className="primary" disabled={busy}>
                {busy ? 'Enviando…' : 'Solicitar contato'}
              </button>
            </form>
          </>
        )}
      </section>
    </div>
  );
}
