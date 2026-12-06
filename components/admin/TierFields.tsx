'use client'

import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { TIER_KEYS, TIER_LABELS, TIER_DEFAULT_NOTES, type TierKey } from '@/lib/product-tiers'

const NONE = 'none'

/** Admin fields: quality tier (select) + optional one-line override. `tier` '' means none. */
export function TierFields({
  tier,
  tierNote,
  onChange,
  ar = true,
}: {
  tier: string
  tierNote: string
  onChange: (next: { tier: string; tierNote: string }) => void
  ar?: boolean
}) {
  const def = tier && TIER_DEFAULT_NOTES[tier as TierKey]
  return (
    <div className="space-y-3 rounded-lg border p-3">
      <div>
        <Label htmlFor="tier">{ar ? 'مستوى الجودة' : 'Quality tier'}</Label>
        <Select value={tier || NONE} onValueChange={(v) => onChange({ tier: v === NONE ? '' : v, tierNote })}>
          <SelectTrigger id="tier"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={NONE}>{ar ? 'بدون (لا يظهر)' : 'None (hidden)'}</SelectItem>
            {TIER_KEYS.map((k) => (
              <SelectItem key={k} value={k}>{TIER_LABELS[k]}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {tier && (
        <div>
          <Label htmlFor="tierNote">{ar ? 'سطر الفرق (اختياري، يستبدل السطر الافتراضي)' : 'Difference line (optional override)'}</Label>
          <Input id="tierNote" value={tierNote} maxLength={200} onChange={(e) => onChange({ tier, tierNote: e.target.value })}
            placeholder={def || (ar ? 'اكتب سطرًا واحدًا عن الفرق في الخامة أو التقفيل' : 'One line about material/finish')} />
        </div>
      )}
    </div>
  )
}
