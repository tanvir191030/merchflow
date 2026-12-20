'use client';

import * as React from 'react';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import type { DepartmentPayload } from '@/types/department';

export function MessageEditor({
  payload,
  onChangeText,
}: {
  payload: DepartmentPayload;
  onChangeText: (patch: {
    subject?: string;
    bodyText?: string;
    whatsappText?: string;
  }) => void;
}) {
  return (
    <Tabs defaultValue="tables" className="w-full">
      <TabsList className="h-8 w-full justify-start bg-[#F8FAFC]">
        <TabsTrigger value="tables" className="text-[11.5px]">
          Data Tables ({payload.tables.length})
        </TabsTrigger>
        <TabsTrigger value="email" className="text-[11.5px]">
          Email Draft
        </TabsTrigger>
        <TabsTrigger value="whatsapp" className="text-[11.5px]">
          WhatsApp ({payload.whatsappText.length}/1000)
        </TabsTrigger>
      </TabsList>

      <TabsContent value="tables" className="mt-2.5 space-y-3">
        {payload.tables.length === 0 ? (
          <p className="rounded-lg border border-dashed border-[#E2E8F0] bg-[#F8FAFC] px-3 py-4 text-center text-xs text-[#64748B]">
            No structured tables for this card.
          </p>
        ) : (
          payload.tables.map((tbl) => (
            <div
              key={tbl.title}
              className="overflow-hidden rounded-lg border border-[#E2E8F0]"
            >
              <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-[11px] font-semibold text-[#334155]">
                {tbl.title}
              </div>
              <div className="overflow-x-auto max-h-48">
                <table className="w-full text-[11.5px]">
                  <thead className="bg-[#F8FAFC]/80 border-b border-[#F1F5F9]">
                    <tr>
                      {tbl.columns.map((c) => (
                        <th
                          key={c}
                          className="px-2.5 py-1.5 text-left font-semibold text-[#64748B] whitespace-nowrap"
                        >
                          {c}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {tbl.rows.map((row, rIdx) => (
                      <tr key={rIdx}>
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className="px-2.5 py-1.5 text-[#0F172A] whitespace-nowrap font-mono text-[11px] tabular-nums"
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))
        )}
      </TabsContent>

      <TabsContent value="email" className="mt-2.5 space-y-2.5">
        <div className="space-y-1">
          <span className="text-[11px] font-medium text-[#64748B]">Subject</span>
          <Input
            value={payload.subject}
            maxLength={200}
            onChange={(e) => onChangeText({ subject: e.target.value })}
            className="h-8 text-xs"
          />
        </div>
        <div className="space-y-1">
          <span className="text-[11px] font-medium text-[#64748B]">
            Email Body (Plain Text + Structured Tables Appended)
          </span>
          <Textarea
            value={payload.bodyText}
            maxLength={4000}
            onChange={(e) => onChangeText({ bodyText: e.target.value })}
            className="min-h-[140px] text-xs leading-relaxed"
          />
        </div>
      </TabsContent>

      <TabsContent value="whatsapp" className="mt-2.5 space-y-2">
        <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
          <Textarea
            value={payload.whatsappText}
            maxLength={1000}
            onChange={(e) => onChangeText({ whatsappText: e.target.value })}
            className="min-h-[130px] border-0 bg-transparent p-0 font-mono text-xs leading-relaxed shadow-none focus-visible:ring-0"
          />
          <div className="mt-1.5 flex justify-end border-t border-[#E2E8F0] pt-1.5">
            <span className="font-mono text-[10.5px] tabular-nums text-[#64748B]">
              {payload.whatsappText.length} / 1,000 chars
            </span>
          </div>
        </div>
      </TabsContent>
    </Tabs>
  );
}
