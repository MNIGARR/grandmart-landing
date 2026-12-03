import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="container" style={{ padding: '96px 0', textAlign: 'center' }}>
      <h1>Səhifə tapılmadı</h1>
      <p style={{ color: 'var(--c-muted)', margin: '12px 0 24px' }}>Axtardığınız səhifə mövcud deyil və ya köçürülüb.</p>
      <Link className="btn btn--primary" href="/">Ana səhifəyə qayıt</Link>
    </div>
  );
}
