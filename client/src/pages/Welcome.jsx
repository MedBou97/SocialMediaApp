import { useNavigate } from "react-router-dom";

export default function Welcome() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-b from-yellow-50 to-slate-300">
      <header className="max-w-6xl mx-auto px-5 pt-10 pb-6">
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
          Welcome to <span className="text-blue-600">Media App</span>
        </h1>
        <p className="mt-3 text-slate-600 max-w-2xl">
          Many drivers here are left alone after accidents—insurance feels like
          just a paper for checkpoints. This community raises awareness,
          collects real cases, and speaks directly with insurance companies on
          your behalf to push for fair repairs and payouts. Join us to share
          your story, learn your rights, and get practical help that actually
          moves things forward.
        </p>
      </header>

      <main className="max-w-6xl mx-auto px-5">
        <section className="bg-white rounded-2xl shadow border p-6 md:p-8">
          <div className="grid md:grid-cols-2 gap-8 items-center">
            <div>
              <h2 className="text-2xl font-semibold">Why join?</h2>
              <ul className="mt-4 space-y-3 text-slate-700">
                <li className="flex items-start gap-3">
                  <span className="mt-1 inline-block h-2 w-2 rounded-full bg-blue-600" />
                  <span>
                    We help drivers get real support from their insurers—through
                    awareness, case follow-ups, and advocacy
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="mt-1 inline-block h-2 w-2 rounded-full bg-blue-600" />
                  <span>
                    {" "}
                    Communicate and share your thought and ideas with people who
                    believe in this noble cause.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="mt-1 inline-block h-2 w-2 rounded-full bg-blue-600" />
                  <span>Profiles, bios, and a friendly member directory.</span>
                </li>
              </ul>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  onClick={() => navigate("/login")}
                  className="rounded-full bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 font-medium shadow-sm transition"
                >
                  Be a part of our cause
                </button>
              </div>
            </div>

            {/* Simple illustration block */}
            <div className="hidden md:block">
              <div className="aspect-video w-full rounded-2xl bg-gradient-to-br from-blue-50 via-white to-purple-50 border shadow-inner flex items-center justify-center">
                <div className="text-slate-500 text-center px-6">
                  <div className="text-6xl mb-4">💬</div>
                  <div className="font-medium">Chats, Posts & Communities</div>
                  <div className="text-sm">Join now to explore.</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Tiny footer */}
        <p className="text-center text-xs text-slate-500 mt-8">
          By joining, you agree to our community guidelines.
        </p>
      </main>
    </div>
  );
}
