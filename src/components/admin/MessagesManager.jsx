import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { MessageCircle, Send, Mail } from 'lucide-react';
import { format, parseISO } from 'date-fns';

export default function MessagesManager() {
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [replyText, setReplyText] = useState('');
  const queryClient = useQueryClient();

  const { data: allMessages = [] } = useQuery({
    queryKey: ['admin-messages'],
    queryFn: () => base44.entities.Message.list('-created_date'),
    refetchInterval: 5000
  });

  // Group by conversation
  const conversations = {};
  allMessages.forEach(msg => {
    if (!conversations[msg.conversation_id]) {
      conversations[msg.conversation_id] = {
        id: msg.conversation_id,
        parent_email: msg.parent_email,
        parent_name: msg.parent_name,
        messages: [],
        lastMessage: msg,
        unreadCount: 0
      };
    }
    conversations[msg.conversation_id].messages.push(msg);
    if (!msg.is_read && msg.sender_type === 'parent') {
      conversations[msg.conversation_id].unreadCount++;
    }
  });

  const conversationList = Object.values(conversations).sort(
    (a, b) => new Date(b.lastMessage.created_date) - new Date(a.lastMessage.created_date)
  );

  const sendMutation = useMutation({
    mutationFn: async (msg) => {
      await base44.entities.Message.create(msg);
      // Mark parent messages as read
      const unreadParentMsgs = conversations[selectedConversation.id].messages.filter(
        m => !m.is_read && m.sender_type === 'parent'
      );
      await Promise.all(
        unreadParentMsgs.map(m => base44.entities.Message.update(m.id, { is_read: true }))
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-messages']);
      setReplyText('');
    }
  });

  const handleReply = () => {
    if (!replyText.trim() || !selectedConversation) return;

    sendMutation.mutate({
      parent_email: selectedConversation.parent_email,
      parent_name: selectedConversation.parent_name,
      sender_type: 'admin',
      content: replyText.trim(),
      conversation_id: selectedConversation.id,
      is_read: true
    });
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Parent Messages</h1>

      <div className="grid grid-cols-3 gap-6">
        {/* Conversation List */}
        <Card className="border-0 shadow-md col-span-1">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Mail className="w-5 h-5" />
              Conversations
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y max-h-[600px] overflow-y-auto">
              {conversationList.length === 0 ? (
                <div className="p-8 text-center text-gray-500">
                  <MessageCircle className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p className="text-sm">No messages yet</p>
                </div>
              ) : (
                conversationList.map((conv) => (
                  <button
                    key={conv.id}
                    onClick={() => setSelectedConversation(conv)}
                    className={`w-full p-4 text-left hover:bg-gray-50 transition-colors ${
                      selectedConversation?.id === conv.id ? 'bg-orange-50 border-l-4 border-orange-500' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <p className="font-medium text-gray-900">{conv.parent_name}</p>
                        <p className="text-sm text-gray-500">{conv.parent_email}</p>
                        <p className="text-sm text-gray-600 mt-1 line-clamp-1">
                          {conv.lastMessage.content}
                        </p>
                      </div>
                      {conv.unreadCount > 0 && (
                        <Badge className="bg-orange-500 text-white">
                          {conv.unreadCount}
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-gray-400 mt-2">
                      {format(parseISO(conv.lastMessage.created_date), 'MMM d, h:mm a')}
                    </p>
                  </button>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Message Thread */}
        <Card className="border-0 shadow-md col-span-2">
          <CardHeader>
            <CardTitle className="text-lg">
              {selectedConversation ? (
                <div>
                  <p className="font-semibold">{selectedConversation.parent_name}</p>
                  <p className="text-sm text-gray-500 font-normal">
                    {selectedConversation.parent_email}
                  </p>
                </div>
              ) : (
                'Select a conversation'
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!selectedConversation ? (
              <div className="text-center py-12 text-gray-500">
                <MessageCircle className="w-16 h-16 mx-auto mb-3 text-gray-300" />
                <p>Select a conversation to view messages</p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Messages */}
                <div className="h-[400px] overflow-y-auto space-y-3 p-4 bg-gray-50 rounded-lg">
                  {selectedConversation.messages
                    .sort((a, b) => new Date(a.created_date) - new Date(b.created_date))
                    .map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex ${msg.sender_type === 'admin' ? 'justify-end' : 'justify-start'}`}
                      >
                        <div className={`max-w-[75%]`}>
                          <div className={`rounded-2xl px-4 py-2 ${
                            msg.sender_type === 'admin'
                              ? 'bg-orange-500 text-white'
                              : 'bg-white border border-gray-200 text-gray-900'
                          }`}>
                            <p className="text-sm">{msg.content}</p>
                          </div>
                          <p className="text-xs text-gray-400 mt-1 px-2">
                            {format(parseISO(msg.created_date), 'MMM d, h:mm a')}
                          </p>
                        </div>
                      </div>
                    ))}
                </div>

                {/* Reply Input */}
                <div className="flex gap-2">
                  <Input
                    placeholder="Type your reply..."
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleReply()}
                    className="flex-1"
                  />
                  <Button
                    onClick={handleReply}
                    disabled={!replyText.trim() || sendMutation.isPending}
                    className="bg-orange-500 hover:bg-orange-600"
                  >
                    <Send className="w-4 h-4 mr-2" />
                    Send
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}