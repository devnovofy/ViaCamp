import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Home, Users, CreditCard, Settings, MessageCircle, 
  Download, Sun, Moon, Globe, ChevronRight, Plus,
  FileText, Calendar, User, ClipboardList, ShoppingBag, Sparkles, BookOpen
} from 'lucide-react';
import ParentNotificationBanner from '@/components/dashboard/ParentNotificationBanner';
import PinDisplay from '@/components/dashboard/PinDisplay';
import CamperCard from '@/components/dashboard/CamperCard';
import CommunityFeed from '@/components/dashboard/CommunityFeed';
import MessagingWidget from '@/components/dashboard/MessagingWidget';
import ScheduleView from '@/components/dashboard/ScheduleView';
import MedicalFormsManager from '@/components/dashboard/MedicalFormsManager';
import MerchandiseTracker from '@/components/dashboard/MerchandiseTracker';
import FamilyProfile from '@/components/dashboard/FamilyProfile';
import ActivityEnrollment from '@/components/dashboard/ActivityEnrollment';
import DocumentsCenter from '@/components/dashboard/DocumentsCenter';
import AccountSettings from '@/components/dashboard/AccountSettings';
import DonationCampaigns from '@/components/dashboard/DonationCampaigns';
import { format, parseISO } from 'date-fns';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { toArray } from '@/lib/utils';

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState('home');
  const [highContrast, setHighContrast] = useState(false);
  const [language, setLanguage] = useState('en');
  const [userEmail, setUserEmail] = useState('');
  const [userName, setUserName] = useState('');
  const queryClient = useQueryClient();

  useEffect(() => {
    const loadUser = async () => {
      try {
        const user = await base44.auth.me();
        setUserEmail(user.email);
        setUserName(user.full_name || user.email);
      } catch (e) {
        // Not logged in
      }
    };
    loadUser();
  }, []);

  const { data: campersRaw = [] } = useQuery({
    queryKey: ['campers', userEmail],
    queryFn: () => base44.entities.Camper.filter({ parent_email: userEmail }),
    enabled: !!userEmail
  });

  const { data: registrationsRaw = [] } = useQuery({
    queryKey: ['registrations', userEmail],
    queryFn: () => base44.entities.Registration.filter({ parent_email: userEmail }),
    enabled: !!userEmail
  });

  const { data: ordersRaw = [] } = useQuery({
    queryKey: ['orders', userEmail],
    queryFn: () => base44.entities.Order.filter({ parent_email: userEmail }),
    enabled: !!userEmail
  });

  const { data: paymentsRaw = [] } = useQuery({
    queryKey: ['payments', userEmail],
    queryFn: () => base44.entities.Payment.filter({ parent_email: userEmail }),
    enabled: !!userEmail
  });

  const { data: postsRaw = [] } = useQuery({
    queryKey: ['community-posts'],
    queryFn: () => base44.entities.CommunityPost.list('-created_date', 20)
  });

  const { data: cardsRaw = [] } = useQuery({
    queryKey: ['payment-cards', userEmail],
    queryFn: () => base44.entities.PaymentCard.filter({ parent_email: userEmail }),
    enabled: !!userEmail
  });

  const campers = toArray(campersRaw);
  const registrations = toArray(registrationsRaw);
  const orders = toArray(ordersRaw);
  const payments = toArray(paymentsRaw);
  const posts = toArray(postsRaw);
  const cards = toArray(cardsRaw);

  const likeMutation = useMutation({
    mutationFn: async (post) => {
      const isLiked = post.liked_by?.includes(userEmail);
      const newLikedBy = isLiked 
        ? post.liked_by.filter(e => e !== userEmail)
        : [...(post.liked_by || []), userEmail];
      
      await base44.entities.CommunityPost.update(post.id, {
        liked_by: newLikedBy,
        likes_count: newLikedBy.length
      });
    },
    onSuccess: () => queryClient.invalidateQueries(['community-posts'])
  });

  // Build notifications
  const notifications = [];
  campers.forEach(camper => {
    if (!camper.medical_form_complete) {
      notifications.push({
        type: 'medical',
        message: `Action Required: Complete Medical Form for ${camper.first_name}`,
        actionLabel: 'Complete Now',
        actionLink: '#'
      });
    }
  });

  const failedPayments = payments.filter(p => p.status === 'failed');
  if (failedPayments.length > 0) {
    notifications.push({
      type: 'payment',
      message: 'Payment Failed. Please update your card.',
      actionLabel: 'Update Card',
      actionLink: '#financials'
    });
  }

  // Get the pickup PIN from the first registration
  const pickupPin = registrations[0]?.pickup_pin || '1234';

  return (
    <div className={`min-h-screen ${highContrast ? 'bg-black text-white' : 'bg-gray-50'}`}>
      {/* Header */}
      <header className={`${highContrast ? 'bg-black border-white/20' : 'bg-white'} border-b sticky top-0 z-50`}>
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl flex items-center justify-center">
              <span className="text-white font-bold text-lg">V</span>
            </div>
            <span className={`font-bold text-xl ${highContrast ? 'text-white' : 'text-gray-900'}`}>
              ViaCamp Parent Portal
            </span>
          </div>
          
          {/* Settings */}
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setHighContrast(!highContrast)}
              className={highContrast ? 'text-white' : ''}
            >
              {highContrast ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setLanguage(language === 'en' ? 'fr' : 'en')}
              className={highContrast ? 'text-white' : ''}
            >
              <Globe className="w-4 h-4 mr-1" />
              {language.toUpperCase()}
            </Button>
            <Button variant="outline" size="sm">
              <Download className="w-4 h-4 mr-2" />
              Tax Receipt
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6">
        {/* Notifications */}
        <div className="mb-6">
          <ParentNotificationBanner notifications={notifications} />
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className={`mb-6 ${highContrast ? 'bg-white/10' : ''}`}>
            <TabsTrigger value="home" className="flex items-center gap-2">
              <Home className="w-4 h-4" />
              Dashboard
            </TabsTrigger>
            <TabsTrigger value="campers" className="flex items-center gap-2">
              <Users className="w-4 h-4" />
              My Campers
            </TabsTrigger>
            <TabsTrigger value="schedule" className="flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Schedule & Activities
            </TabsTrigger>
            <TabsTrigger value="account" className="flex items-center gap-2">
              <CreditCard className="w-4 h-4" />
              Account & Financials
            </TabsTrigger>
            <TabsTrigger value="resources" className="flex items-center gap-2">
              <BookOpen className="w-4 h-4" />
              Camp Resources
            </TabsTrigger>
          </TabsList>

          {/* DASHBOARD TAB */}
          <TabsContent value="home" className="space-y-6">
            {/* PIN Display */}
            <PinDisplay pin={pickupPin} />

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="border-0 shadow-md">
                <CardContent className="p-6">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                      <Users className="w-6 h-6 text-green-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">My Campers</p>
                      <p className="text-2xl font-bold">{campers.length}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card className="border-0 shadow-md">
                <CardContent className="p-6">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                      <Calendar className="w-6 h-6 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Active Sessions</p>
                      <p className="text-2xl font-bold">{registrations.filter(r => r.status === 'confirmed').length}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card className="border-0 shadow-md">
                <CardContent className="p-6">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-amber-100 rounded-xl flex items-center justify-center">
                      <ClipboardList className="w-6 h-6 text-amber-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Pending Forms</p>
                      <p className="text-2xl font-bold">{campers.filter(c => !c.medical_form_complete).length}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Campers Quick View */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className={`text-xl font-bold ${highContrast ? 'text-white' : 'text-gray-900'}`}>
                  My Campers
                </h2>
                <Button size="sm" variant="outline" onClick={() => setActiveTab('campers')}>
                  View All
                  <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
              
              {campers.length === 0 ? (
                <Card className="border-0 shadow-md">
                  <CardContent className="p-8 text-center">
                    <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500 mb-4">No campers registered yet</p>
                    <Link to={createPageUrl('Registration')}>
                      <Button className="bg-green-600 hover:bg-green-700">
                        Start Registration
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {campers.slice(0, 2).map(camper => (
                    <CamperCard 
                      key={camper.id} 
                      camper={camper} 
                      onEdit={(c) => console.log('Edit', c)}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Donation Campaigns */}
            <DonationCampaigns />

            {/* Upcoming Sessions */}
            <Card className={`border-0 shadow-md ${highContrast ? 'bg-white/5' : ''}`}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-green-600" />
                  Upcoming Sessions
                </CardTitle>
              </CardHeader>
              <CardContent>
                {registrations.length === 0 ? (
                  <p className="text-gray-500 text-center py-4">No upcoming sessions</p>
                ) : (
                  <div className="space-y-3">
                    {registrations.slice(0, 3).map(reg => (
                      <div key={reg.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div>
                          <p className="font-medium">Session</p>
                          <p className="text-sm text-gray-500">
                            {reg.status === 'confirmed' ? 'Confirmed' : 'Pending'}
                          </p>
                        </div>
                        <Badge variant={reg.status === 'confirmed' ? 'default' : 'secondary'}>
                          {reg.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* MY CAMPERS TAB */}
          <TabsContent value="campers" className="space-y-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className={`text-2xl font-bold ${highContrast ? 'text-white' : 'text-gray-900'}`}>
                  My Campers
                </h2>
                <p className="text-gray-500">Manage camper profiles, medical forms, and activity enrollment</p>
              </div>
              <Link to={createPageUrl('Registration')}>
                <Button className="bg-green-600 hover:bg-green-700">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Camper
                </Button>
              </Link>
            </div>

            {campers.length === 0 ? (
              <Card className="border-0 shadow-md">
                <CardContent className="p-8 text-center">
                  <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500 mb-4">No campers registered yet</p>
                  <Link to={createPageUrl('Registration')}>
                    <Button className="bg-green-600 hover:bg-green-700">
                      Start Registration
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ) : (
              <>
                {/* Camper Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {campers.map(camper => (
                    <CamperCard 
                      key={camper.id} 
                      camper={camper} 
                      onEdit={(c) => console.log('Edit', c)}
                    />
                  ))}
                </div>

                {/* Medical Forms Section */}
                <div className="mt-8">
                  <h3 className="text-xl font-semibold mb-4">Medical Information</h3>
                  <MedicalFormsManager campers={campers} />
                </div>

                {/* Activity Enrollment Section */}
                <div className="mt-8">
                  <h3 className="text-xl font-semibold mb-4">Activity Enrollment</h3>
                  <ActivityEnrollment campers={campers} />
                </div>
              </>
            )}
          </TabsContent>

          {/* SCHEDULE & ACTIVITIES TAB */}
          <TabsContent value="schedule" className="space-y-8">
            <div>
              <h2 className={`text-2xl font-bold ${highContrast ? 'text-white' : 'text-gray-900'}`}>
                Camp Schedule
              </h2>
              <p className="text-gray-500 mb-6">View all confirmed sessions and schedules</p>
              <ScheduleView registrations={registrations} campers={campers} />
            </div>

            <div className="border-t pt-8">
              <h2 className={`text-2xl font-bold ${highContrast ? 'text-white' : 'text-gray-900'}`}>
                Activity Enrollment
              </h2>
              <p className="text-gray-500 mb-6">Sign up your campers for available activities</p>
              <ActivityEnrollment campers={campers} />
            </div>
          </TabsContent>

          {/* ACCOUNT & FINANCIALS TAB */}
          <TabsContent value="account" className="space-y-8">
            <div>
              <h2 className={`text-2xl font-bold ${highContrast ? 'text-white' : 'text-gray-900'}`}>
                Family Account
              </h2>
              <p className="text-gray-500 mb-6">Update your contact information and preferences</p>
              <FamilyProfile />
            </div>

            <div className="border-t pt-8">
              <h2 className={`text-2xl font-bold ${highContrast ? 'text-white' : 'text-gray-900'}`}>
                Account Settings
              </h2>
              <p className="text-gray-500 mb-6">Manage notifications, security, and preferences</p>
              <AccountSettings />
            </div>

            <div className="border-t pt-8">
              <h2 className={`text-2xl font-bold ${highContrast ? 'text-white' : 'text-gray-900'}`}>
                Payment Methods & Invoices
              </h2>
              <p className="text-gray-500 mb-6">Manage payment cards and view transaction history</p>
              
              <div className="space-y-6">
                {/* Payment Methods */}
                <Card className="border-0 shadow-md">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center gap-2">
                        <CreditCard className="w-5 h-5 text-slate-500" />
                        Payment Methods
                      </CardTitle>
                      <Button size="sm" variant="outline">
                        <Plus className="w-4 h-4 mr-2" />
                        Add Card
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {cards.length === 0 ? (
                      <p className="text-gray-500 text-center py-4">No payment methods saved</p>
                    ) : (
                      <div className="space-y-3">
                        {cards.map(card => (
                          <div key={card.id} className="flex items-center justify-between p-4 border rounded-lg">
                            <div className="flex items-center gap-3">
                              <div className="w-12 h-8 bg-gradient-to-r from-slate-700 to-slate-600 rounded flex items-center justify-center text-white text-xs font-bold">
                                {card.card_brand?.toUpperCase() || 'CARD'}
                              </div>
                              <div>
                                <p className="font-medium">•••• {card.card_last_four}</p>
                                <p className="text-sm text-gray-500">
                                  Expires {card.expiry_month}/{card.expiry_year}
                                </p>
                              </div>
                            </div>
                            {card.is_default && (
                              <Badge className="bg-emerald-100 text-emerald-700">Default</Badge>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Invoice History */}
                <Card className="border-0 shadow-md">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <FileText className="w-5 h-5 text-slate-500" />
                      Invoice History
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {payments.length === 0 ? (
                      <p className="text-gray-500 text-center py-4">No invoices yet</p>
                    ) : (
                      <div className="space-y-3">
                        {payments.map(payment => (
                          <div key={payment.id} className="flex items-center justify-between p-4 border rounded-lg">
                            <div>
                              <p className="font-medium">
                                ${payment.amount?.toFixed(2)}
                              </p>
                              <p className="text-sm text-gray-500">
                                {payment.payment_date ? format(parseISO(payment.payment_date), 'MMM d, yyyy') : 'Pending'}
                              </p>
                            </div>
                            <div className="flex items-center gap-3">
                              <Badge 
                                variant={payment.status === 'success' ? 'default' : 'secondary'}
                                className={payment.status === 'failed' ? 'bg-red-100 text-red-700' : ''}
                              >
                                {payment.status}
                              </Badge>
                              <Button variant="ghost" size="sm">
                                <Download className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Merchandise Tracker */}
                <div>
                  <h3 className="text-lg font-semibold mb-4">Merchandise & Add-Ons</h3>
                  <MerchandiseTracker orders={orders} campers={campers} />
                </div>
              </div>
            </div>
          </TabsContent>

          {/* CAMP RESOURCES TAB */}
          <TabsContent value="resources" className="space-y-8">
            <div>
              <h2 className={`text-2xl font-bold ${highContrast ? 'text-white' : 'text-gray-900'}`}>
                Community Feed
              </h2>
              <p className="text-gray-500 mb-6">Stay connected with announcements and updates</p>
              <CommunityFeed 
                posts={posts}
                currentUserEmail={userEmail}
                onLike={(post) => likeMutation.mutate(post)}
              />
            </div>

            <div className="border-t pt-8">
              <h2 className={`text-2xl font-bold ${highContrast ? 'text-white' : 'text-gray-900'}`}>
                Documents & Resources
              </h2>
              <p className="text-gray-500 mb-6">Access camp handbook, policies, and important documents</p>
              <DocumentsCenter />
            </div>
          </TabsContent>


        </Tabs>
      </main>

      {/* Messaging Widget */}
      <MessagingWidget userEmail={userEmail} userName={userName} />
    </div>
  );
}