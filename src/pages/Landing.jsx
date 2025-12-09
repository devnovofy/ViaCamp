import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { 
  ArrowRight, Building2, Users, TrendingUp, Shield, 
  Zap, CheckCircle2, Crown, Sparkles
} from 'lucide-react';
import { motion } from 'framer-motion';

export default function Landing() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 bg-black/20 backdrop-blur-lg border-b border-white/10 z-50">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img 
              src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/693488b3965a7d2955516e70/dcae7fad9_InitialLogos.png" 
              alt="ViaCamp Logo" 
              className="h-10 w-auto"
            />
            <span className="font-bold text-xl text-white">ViaCamp</span>
          </div>
          <div className="flex items-center gap-4">
            <Link to={createPageUrl('SuperAdmin')}>
              <Button variant="ghost" className="text-white hover:bg-white/10">
                Platform Login
              </Button>
            </Link>
            <Link to={createPageUrl('Home')}>
              <Button className="bg-green-600 hover:bg-green-700">
                View Demo
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="pt-32 pb-20 px-4">
        <div className="max-w-6xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <span className="inline-flex items-center gap-2 px-4 py-2 bg-green-500/20 text-green-400 rounded-full text-sm font-medium mb-6 border border-green-500/30">
              <Sparkles className="w-4 h-4" />
              Complete Camp Management Platform
            </span>
            <h1 className="text-6xl md:text-7xl font-bold text-white mb-6 leading-tight">
              Run Your Camp Like
              <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-green-500 to-emerald-500">
                A Tech Company
              </span>
            </h1>
            <p className="text-xl text-slate-300 max-w-3xl mx-auto mb-10">
              The all-in-one SaaS platform for day camp operations. Online registration, payment processing, 
              staff management, and parent communication in one beautiful system.
            </p>
            <div className="flex items-center justify-center gap-4">
              <Button size="lg" className="bg-green-600 hover:bg-green-700 h-16 px-10 text-lg">
                Start Free Trial
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
              <Button size="lg" variant="outline" className="h-16 px-10 text-lg border-white/20 text-white hover:bg-white/10">
                Book Demo
              </Button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-16 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { label: 'Camps Powered', value: '50+', icon: Building2 },
              { label: 'Registrations Processed', value: '10,000+', icon: Users },
              { label: 'Revenue Managed', value: '$5M+', icon: TrendingUp }
            ].map((stat, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                viewport={{ once: true }}
              >
                <Card className="bg-white/5 border-white/10 backdrop-blur-lg">
                  <CardContent className="p-6 text-center">
                    <stat.icon className="w-8 h-8 text-green-500 mx-auto mb-3" />
                    <p className="text-4xl font-bold text-white mb-2">{stat.value}</p>
                    <p className="text-slate-400">{stat.label}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-white mb-4">Everything You Need</h2>
            <p className="text-slate-300 text-lg">Full-featured camp management in one platform</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              {
                title: 'Online Registration',
                description: 'Beautiful, mobile-friendly registration flow with email verification, photo uploads, and payment processing',
                icon: Zap
              },
              {
                title: 'Parent Dashboard',
                description: 'Self-service portal for parents with PIN display, medical forms, payment management, and community updates',
                icon: Users
              },
              {
                title: 'Staff Management',
                description: 'Role-based permissions, contract tracking, and daily check-in/check-out with medical alerts',
                icon: Shield
              },
              {
                title: 'Financial Automation',
                description: 'Split billing, installment plans, automatic retries, and detailed financial reporting',
                icon: TrendingUp
              },
              {
                title: 'Bulk Operations',
                description: 'Update multiple sessions at once, manage inventory, and export reports with one click',
                icon: CheckCircle2
              },
              {
                title: 'White Label Ready',
                description: 'Custom branding, domain mapping, and organization-specific configurations',
                icon: Crown
              }
            ].map((feature, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                viewport={{ once: true }}
              >
                <Card className="bg-white/5 border-white/10 backdrop-blur-lg h-full hover:bg-white/10 transition-colors">
                  <CardContent className="p-6">
                    <div className="w-12 h-12 bg-green-500/20 rounded-xl flex items-center justify-center mb-4">
                      <feature.icon className="w-6 h-6 text-green-500" />
                    </div>
                    <h3 className="text-xl font-semibold text-white mb-2">{feature.title}</h3>
                    <p className="text-slate-400">{feature.description}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-white mb-4">Simple, Transparent Pricing</h2>
            <p className="text-slate-300 text-lg">Choose the plan that fits your camp</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                name: 'Starter',
                price: '$199',
                description: 'Perfect for small camps',
                features: ['Up to 100 campers', 'Online registration', 'Payment processing', 'Email support'],
                cta: 'Start Free Trial'
              },
              {
                name: 'Professional',
                price: '$399',
                description: 'For growing organizations',
                features: ['Up to 500 campers', 'Everything in Starter', 'Custom branding', 'Priority support', 'Analytics dashboard'],
                cta: 'Start Free Trial',
                highlighted: true
              },
              {
                name: 'Enterprise',
                price: 'Custom',
                description: 'For large camps',
                features: ['Unlimited campers', 'Everything in Professional', 'White label', 'Dedicated support', 'Custom integrations'],
                cta: 'Contact Sales'
              }
            ].map((plan, i) => (
              <Card
                key={i}
                className={`${
                  plan.highlighted
                    ? 'bg-gradient-to-br from-green-600 to-emerald-600 border-0 scale-105'
                    : 'bg-white/5 border-white/10'
                } backdrop-blur-lg`}
              >
                <CardContent className="p-8">
                  <h3 className={`text-2xl font-bold mb-2 ${plan.highlighted ? 'text-white' : 'text-white'}`}>
                    {plan.name}
                  </h3>
                  <p className={`mb-6 ${plan.highlighted ? 'text-white/90' : 'text-slate-400'}`}>
                    {plan.description}
                  </p>
                  <div className="mb-6">
                    <span className={`text-5xl font-bold ${plan.highlighted ? 'text-white' : 'text-white'}`}>
                      {plan.price}
                    </span>
                    {plan.price !== 'Custom' && (
                      <span className={plan.highlighted ? 'text-white/80' : 'text-slate-400'}>/month</span>
                    )}
                  </div>
                  <ul className="space-y-3 mb-8">
                    {plan.features.map((feature, j) => (
                      <li key={j} className={`flex items-start gap-2 ${plan.highlighted ? 'text-white' : 'text-slate-300'}`}>
                        <CheckCircle2 className={`w-5 h-5 flex-shrink-0 mt-0.5 ${plan.highlighted ? 'text-white' : 'text-green-500'}`} />
                        {feature}
                      </li>
                    ))}
                  </ul>
                  <Button
                    className={`w-full ${
                      plan.highlighted
                        ? 'bg-white text-green-600 hover:bg-white/90'
                        : 'bg-green-600 hover:bg-green-700'
                    }`}
                  >
                    {plan.cta}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <div className="bg-gradient-to-br from-green-600 to-emerald-600 rounded-3xl p-12">
            <h2 className="text-4xl font-bold text-white mb-6">
              Ready to Transform Your Camp?
            </h2>
            <p className="text-xl text-white/90 mb-8">
              Join the camps already using ViaCamp to streamline operations
            </p>
            <Button size="lg" className="bg-white text-green-600 hover:bg-white/90 h-16 px-12 text-xl">
              Start Your Free Trial
              <ArrowRight className="w-6 h-6 ml-2" />
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 py-12">
        <div className="max-w-6xl mx-auto px-4 text-center">
          <p className="text-slate-400">© 2025 ViaCamp. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}