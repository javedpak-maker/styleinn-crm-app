import React, { useEffect, useState } from 'react';
import { MessageCircle, Send, X } from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { buildWhatsAppUrl, renderTemplateBody } from '../lib/formatters';
import type { Lead } from '../types/crm';

interface WhatsAppQuickChatModalProps {
  lead: Lead | null;
  onClose: () => void;
}

export const WhatsAppQuickChatModal: React.FC<WhatsAppQuickChatModalProps> = ({ lead, onClose }) => {
  const { templates } = useCRM();
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [messageText, setMessageText] = useState<string>('');

  useEffect(() => {
    if (!lead) return;
    if (templates.length > 0) {
      setSelectedTemplateId(templates[0].id);
      setMessageText(renderTemplateBody(templates[0].message_body, lead));
    } else {
      setSelectedTemplateId('');
      setMessageText(
        `Assalam-o-Alaikum ${lead.customer_name}! Following up regarding ${lead.business_name || lead.interested_in || 'your inquiry'}.`
      );
    }
  }, [lead, templates]);

  if (!lead) return null;

  const handleSelectTemplate = (tplId: string) => {
    setSelectedTemplateId(tplId);
    const tpl = templates.find((t) => t.id === tplId);
    if (tpl) {
      setMessageText(renderTemplateBody(tpl.message_body, lead));
    }
  };

  const handleSend = () => {
    const url = buildWhatsAppUrl(lead.phone, messageText);
    window.open(url, '_blank', 'noopener,noreferrer');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#141619]/45 backdrop-blur-[2px] p-0 sm:p-4">
      <div className="bg-white border border-[#E7E2DA] rounded-t-2xl sm:rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-editorial max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#E7E2DA]">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#0F766E]/10 text-[#0F766E] flex items-center justify-center">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-heading text-lg font-bold text-[#141619]">WhatsApp Quick-Chat</h3>
              <p className="text-xs text-[#5B616A]">
                {lead.customer_name} • <span className="font-mono-num">{lead.phone}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="touch-target flex items-center justify-center text-[#5B616A] hover:text-[#141619] rounded-xl"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5B616A] mb-2">
              Choose Template
            </label>
            <div className="flex flex-wrap gap-2">
              {templates.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleSelectTemplate(tpl.id)}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                    selectedTemplateId === tpl.id
                      ? 'bg-[#0F766E] text-white border-[#0F766E]'
                      : 'bg-[#FAF8F5] text-[#141619] border-[#E7E2DA] hover:border-[#0F766E]/50'
                  }`}
                >
                  {tpl.title}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#5B616A] mb-1.5">
              Message Preview (Editable)
            </label>
            <textarea
              rows={5}
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] p-3 text-sm text-[#141619] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
            />
          </div>

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 h-11 rounded-xl border border-[#E7E2DA] text-sm font-semibold text-[#141619] hover:bg-[#FAF8F5]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSend}
              className="flex-1 h-11 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <Send className="w-4 h-4" />
              Open in WhatsApp
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
