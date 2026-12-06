export default function SignUpPage() {
  return (
    <>
      {/* Hero */}
      <section className="relative bg-gradient-to-br from-primary via-primary-dark to-primary-light text-white overflow-hidden">
        <div className="absolute inset-0 bg-[url('/grid-pattern.svg')] opacity-10" />
        <div className="relative max-w-screen-xl mx-auto px-4 py-20 md:py-28 text-center">
          <h1 className="text-4xl md:text-6xl font-bold mb-6 tracking-tight font-poppins">
            Join the{" "}
            <span className="text-gold">Fat Big Quiz</span>{" "}
            Community
          </h1>
          <p className="text-lg md:text-xl text-white/70 max-w-2xl mx-auto">
            Get the latest quiz packs, game show updates, and exclusive content delivered straight to your inbox.
          </p>
        </div>
      </section>

      {/* Sign Up Form */}
      <section className="bg-background py-16 md:py-20">
        <div className="max-w-lg mx-auto px-4">
          <div className="bg-white rounded-xl shadow-xl p-8 border border-border -mt-12 relative z-10">
            <h2 className="text-3xl font-bold text-text-primary mb-6 text-center font-poppins">
              Sign Up
            </h2>
            <iframe
              src="https://form-builder.laurence.computer/embed/5"
              style={{ width: '100%', border: 'none', minHeight: '520px' }}
              title="Sign up for the Fat Big Quiz newsletter"
            />
          </div>
        </div>
      </section>
    </>
  );
}
