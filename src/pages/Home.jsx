import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { 
  ArrowRight, Users, Calendar, Shield, CreditCard, 
  MessageCircle, CheckCircle2, Sun, Star
} from 'lucide-react';
import { motion } from 'framer-motion';

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-orange-50">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 bg-white/80 backdrop-blur-lg border-b border-gray-100 z-50">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-amber-500 rounded-xl flex items-center justify-center">
              <Sun className="w-6 h-6 text-white" />
            </div>
            <span className="font-bold text-xl text-gray-900">Summer Camp</span>
          </div>
          <div className="flex items-center gap-4">
            <Link to={createPageUrl('Dashboard')}>
              <Button variant="ghost">Parent Login</Button>
            </Link>
            <Link to={createPageUrl('Admin')}>
              <Button variant="ghost">Staff Login</Button>
            </Link>
            <Link to={createPageUrl('Registration')}>
              <Button className="bg-orange-500 hover:bg-orange-600">
                Register Now
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="pt-32 pb-20 px-4">
        <div className="max-w-6xl mx-auto">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center"
          >
            <span className="inline-block px-4 py-2 bg-orange-100 text-orange-700 rounded-full text-sm font-medium mb-6">
              Summer 2025 Registration Open
            </span>
            <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6 leading-tight">
              Create Unforgettable
              <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-500 to-amber-500">
                Summer Memories
              </span>
            </h1>
            <p className="text-xl text-gray-500 max-w-2xl mx-auto mb-10">
              Join thousands of families who trust our day camp for safe, fun, and enriching summer experiences.
            </p>
            <div className="flex items-center justify-center gap-4">
              <Link to={createPageUrl('Registration')}>
                <Button size="lg" className="bg-orange-500 hover:bg-orange-600 h-14 px-8 text-lg">
                  Start Registration
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </Link>
              <Button size="lg" variant="outline" className="h-14 px-8 text-lg">
                View Programs
              </Button>
            </div>
          </motion.div>

          {/* Hero Image Placeholder */}
          <motion.div 
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="mt-16 rounded-3xl overflow-hidden shadow-2xl"
          >
            <img 
              src="https://images.unsplash.com/photo-1596464716127-f2a82984de30?w=1200&h=600&fit=crop"
              alt="Happy campers"
              className="w-full h-[400px] object-cover"
            />
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 bg-white">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Why Families Choose Us</h2>
            <p className="text-gray-500 max-w-2xl mx-auto">
              Our comprehensive platform makes camp registration easy while keeping your children safe
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                icon: Shield,
                title: 'Daily PIN Check-In',
                description: 'Secure pickup verification with unique family PINs and authorized pickup lists'
              },
              {
                icon: Calendar,
                title: 'Flexible Scheduling',
                description: 'Choose full weeks or individual drop-in days that fit your family\'s schedule'
              },
              {
                icon: CreditCard,
                title: 'Easy Payment Plans',
                description: 'Split billing and monthly installments make camp affordable for everyone'
              },
              {
                icon: MessageCircle,
                title: 'Community Updates',
                description: 'Stay connected with real-time updates, photos, and announcements from camp'
              },
              {
                icon: Users,
                title: 'Sibling Management',
                description: 'Register multiple children easily with smart data copying features'
              },
              {
                icon: CheckCircle2,
                title: 'Medical Forms',
                description: 'Complete health forms at your pace with reminders to ensure safety'
              }
            ].map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                viewport={{ once: true }}
              >
                <Card className="border-0 shadow-lg h-full hover:shadow-xl transition-shadow">
                  <CardContent className="p-6">
                    <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center mb-4">
                      <feature.icon className="w-6 h-6 text-orange-600" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">{feature.title}</h3>
                    <p className="text-gray-500">{feature.description}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 bg-gradient-to-br from-slate-800 to-slate-900 text-white">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold mb-4">Loved by Families</h2>
            <p className="text-slate-300">See what parents are saying about our camp</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                quote: "The registration process was so easy! I registered both kids in under 10 minutes.",
                author: "Sarah M.",
                role: "Parent of 2"
              },
              {
                quote: "I love the daily PIN system. It gives me peace of mind knowing pickup is secure.",
                author: "Michael R.",
                role: "Parent"
              },
              {
                quote: "The payment plan option made camp possible for our family this year.",
                author: "Jennifer L.",
                role: "Parent of 3"
              }
            ].map((testimonial, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                viewport={{ once: true }}
                className="bg-white/5 backdrop-blur-lg rounded-2xl p-6"
              >
                <div className="flex gap-1 mb-4">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-5 h-5 fill-orange-400 text-orange-400" />
                  ))}
                </div>
                <p className="text-lg mb-4">&quot;{testimonial.quote}&quot;</p>
                <div>
                  <p className="font-semibold">{testimonial.author}</p>
                  <p className="text-sm text-slate-400">{testimonial.role}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl font-bold text-gray-900 mb-6">
            Ready to Register?
          </h2>
          <p className="text-xl text-gray-500 mb-10">
            Spots fill up fast! Secure your child's place at camp today.
          </p>
          <Link to={createPageUrl('Registration')}>
            <Button size="lg" className="bg-orange-500 hover:bg-orange-600 h-16 px-12 text-xl">
              Start Registration Now
              <ArrowRight className="w-6 h-6 ml-2" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-50 border-t py-12">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-amber-500 rounded-xl flex items-center justify-center">
                <Sun className="w-6 h-6 text-white" />
              </div>
              <span className="font-bold text-xl text-gray-900">Summer Camp</span>
            </div>
            <p className="text-gray-400 text-sm">
              © 2025 Summer Camp. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}