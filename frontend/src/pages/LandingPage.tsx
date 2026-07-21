import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, Layers, FileCode, ArrowRight, CheckCircle2 } from 'lucide-react';
import { Button } from '../components/ui/Button';

export const LandingPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between overflow-x-hidden">
      {/* Top Navbar */}
      <header className="px-6 py-4 flex items-center justify-between max-w-7xl mx-auto w-full z-10">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-brand-600 flex items-center justify-center text-white font-bold text-lg shadow-sm">
            S
          </div>
          <span className="font-extrabold text-slate-800 tracking-tight text-lg">SwaggerSpace</span>
        </div>

        <div className="flex items-center gap-4">
          <Link to="/login">
            <Button variant="ghost" size="sm" className="font-semibold text-slate-600 hover:text-slate-900">
              Sign In
            </Button>
          </Link>
          <Link to="/register">
            <Button size="sm" className="shadow-sm">
              Get Started
            </Button>
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-12 max-w-7xl mx-auto w-full text-center gap-8 z-10">
        <div className="flex flex-col gap-4 items-center">
          {/* Tagline Badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-50 border border-brand-100 text-brand-700 text-xs font-bold uppercase tracking-wider">
            <span>Sprint 1 Live</span>
            <span className="h-1.5 w-1.5 bg-brand-600 rounded-full animate-pulse" />
          </div>

          {/* Heading */}
          <h1 className="text-4xl sm:text-6xl font-extrabold text-slate-900 tracking-tight max-w-3xl leading-[1.1] font-sans">
            The Enterprise Hub for <span className="text-brand-600">OpenAPI</span> Specifications
          </h1>

          {/* Subheading */}
          <p className="text-base sm:text-lg text-slate-500 max-w-2xl mt-2 leading-relaxed">
            Collaborate, version, and manage your Swagger files inside a modern platform with role-based access, automated workspaces, and robust user auditing.
          </p>
        </div>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row items-center gap-4 mt-2">
          <Link to="/register">
            <Button size="lg" className="shadow-md gap-2">
              Onboard Organization <ArrowRight className="h-5 w-5" />
            </Button>
          </Link>
          <Link to="/login">
            <Button variant="secondary" size="lg" className="shadow-sm border-slate-200">
              Access Dashboard
            </Button>
          </Link>
        </div>

        {/* Visual Preview Section (Sleek cards layout placeholder) */}
        <div className="relative mt-8 max-w-4xl w-full rounded-2xl bg-white border border-slate-100/80 shadow-premium p-4 md:p-6 select-none">
          <div className="absolute inset-0 bg-gradient-to-tr from-brand-600/5 to-transparent rounded-2xl pointer-events-none" />
          
          {/* Inner Card layout resembling the dashboard switcher */}
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 bg-red-400 rounded-full" />
                <span className="h-3 w-3 bg-yellow-400 rounded-full" />
                <span className="h-3 w-3 bg-green-400 rounded-full" />
              </div>
              <div className="px-3 py-1 bg-slate-100 text-[10px] text-slate-500 rounded-lg font-mono">
                https://swaggerspace.com/dashboard
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-left">
              <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl flex flex-col gap-2">
                <FileCode className="h-5 w-5 text-brand-600" />
                <h4 className="text-sm font-bold text-slate-800">Secure Onboarding</h4>
                <p className="text-xs text-slate-500">Create your organization, auto-provision a workspace, and deploy admin settings in seconds.</p>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl flex flex-col gap-2">
                <Shield className="h-5 w-5 text-brand-600" />
                <h4 className="text-sm font-bold text-slate-800">Role Access Guards</h4>
                <p className="text-xs text-slate-500">Strict separation between Admin configuration, Editor updates, and Viewer visibility models.</p>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl flex flex-col gap-2">
                <Layers className="h-5 w-5 text-brand-600" />
                <h4 className="text-sm font-bold text-slate-800">Unified Switcher</h4>
                <p className="text-xs text-slate-500">Keep documents cataloged inside isolated workspaces mapped under your enterprise account.</p>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Feature Bullet List */}
      <section className="bg-white border-t border-slate-100 py-12 px-6">
        <div className="max-w-4xl mx-auto grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="flex gap-3">
            <CheckCircle2 className="h-5 w-5 text-brand-600 flex-shrink-0" />
            <div>
              <h4 className="text-sm font-bold text-slate-800">Built-in Password Security</h4>
              <p className="text-xs text-slate-500 mt-0.5">Automated hashing with bcryptjs and secure password reset tokens protect admin credentials.</p>
            </div>
          </div>
          <div className="flex gap-3">
            <CheckCircle2 className="h-5 w-5 text-brand-600 flex-shrink-0" />
            <div>
              <h4 className="text-sm font-bold text-slate-800">Activity Log Audits</h4>
              <p className="text-xs text-slate-500 mt-0.5">Every login, registration, and status change is logged into a permanent MongoDB log collection.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 py-8 px-6 text-center border-t border-slate-800">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs">&copy; 2026 SwaggerSpace. All rights reserved.</p>
          <div className="flex gap-4 text-xs font-semibold">
            <span className="hover:text-white transition-colors cursor-pointer">Security Protocol</span>
            <span className="hover:text-white transition-colors cursor-pointer">API Agreement</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
