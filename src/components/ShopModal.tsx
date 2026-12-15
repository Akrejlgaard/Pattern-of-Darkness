import { useState } from 'react';
import {
  Check,
  Coins,
  FlaskConical,
  Gem,
  Gift,
  Shield,
  Sparkles,
  Sword,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  ABILITY_UPGRADES,
  ARMORS,
  CRYSTAL_PACKS,
  LOOTBOX_COST_CRYSTALS,
  LOOTBOX_COST_GOLD,
  LOOTBOX_ENTRIES,
  WEAPONS,
  type CrystalPack,
} from '../game/gameData';
import {
  getUpgradeCurrentCost,
  POTION_COST_GOLD,
  type HeroState,
  type UpgradeRanks,
} from '../game/combatEngine';
import type { LootboxEntry } from '../game/mathModel';

interface ShopModalProps {
  hero: HeroState;
  onClose: () => void;
  onBuyWeapon: (weaponId: string) => void;
  onEquipWeapon: (weaponId: string) => void;
  onBuyArmor: (armorId: string) => void;
  onEquipArmor: (armorId: string) => void;
  onBuyUpgrade: (upgradeId: keyof UpgradeRanks) => void;
  onBuyPotion: () => void;
  onOpenLootbox: (currency: 'gold' | 'crystals') => LootboxEntry | null;
  onBuyCrystalPack: (pack: CrystalPack) => void;
}

type ShopTab = 'gear' | 'upgrades' | 'lootbox' | 'crystals';

export default function ShopModal({
  hero,
  onClose,
  onBuyWeapon,
  onEquipWeapon,
  onBuyArmor,
  onEquipArmor,
  onBuyUpgrade,
  onBuyPotion,
  onOpenLootbox,
  onBuyCrystalPack,
}: ShopModalProps) {
  const [tab, setTab] = useState<ShopTab>('gear');
  const [spinning, setSpinning] = useState(false);
  const [lastLoot, setLastLoot] = useState<LootboxEntry | null>(null);
  const [nearMissNote, setNearMissNote] = useState<string>('');

  const handleLootboxRoll = (currency: 'gold' | 'crystals') => {
    if (spinning) return;
    if (currency === 'gold' && hero.gold < LOOTBOX_COST_GOLD) return;
    if (currency === 'crystals' && hero.crystals < LOOTBOX_COST_CRYSTALS) return;

    setSpinning(true);
    setNearMissNote('');
    window.setTimeout(() => {
      const result = onOpenLootbox(currency);
      setSpinning(false);
      if (result) {
        setLastLoot(result);
        if (result.rarity !== 'Legendarisk') {
          setNearMissNote('Åh, så tæt på! Gylden Jackpot (320 Guld) var lige ved siden af!');
        } else {
          setNearMissNote('UTROLIGT! Du ramte den 3% Legendariske Jackpot!');
        }
      }
    }, 650);
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Kryptens Butik"
    >
      <div className="rpg-panel-gold flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#3d3456] px-5 py-4">
          <div>
            <h2 className="font-display text-xl font-bold text-amber-300">Kryptens Butik</h2>
            <p className="text-xs text-slate-300">
              Opgradér våben, rustning, evner eller prøv lykken i Skattekisten.
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3 text-sm font-bold font-mono-num">
              <span className="flex items-center gap-1 text-amber-300">
                <Coins className="h-4 w-4" />
                {Math.round(hero.gold)}
              </span>
              <span className="flex items-center gap-1 text-sky-300">
                <Gem className="h-4 w-4" />
                {Math.round(hero.crystals)}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Luk butik"
              className="rpg-btn flex h-9 w-9 items-center justify-center border border-[#4a3f66] bg-[#211b33] text-slate-200 hover:border-amber-400"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-1 border-b border-[#3d3456] bg-[#120e1c] px-5 py-2.5 overflow-x-auto">
          {[
            { id: 'gear' as const, label: 'Udstyr & Eliksir', icon: Sword },
            { id: 'upgrades' as const, label: 'Evner', icon: TrendingUp },
            { id: 'lootbox' as const, label: 'Mystisk Skattekiste', icon: Gift },
            { id: 'crystals' as const, label: 'Krystaller', icon: Gem },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`rpg-btn flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold whitespace-nowrap shrink-0 ${
                  active
                    ? 'border border-amber-400 bg-amber-500/20 text-amber-200'
                    : 'border border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'gear' && (
            <div className="space-y-6">
              {/* Quick Potion Row */}
              <div className="flex flex-wrap items-center justify-between gap-3 border border-[#3d3456] bg-[#1c172b] p-3.5">
                <div className="flex items-center gap-3">
                  <FlaskConical className="h-5 w-5 text-emerald-400" />
                  <div>
                    <div className="text-sm font-bold text-slate-100">
                      Helbredelseseliksir (Du har: {hero.potions})
                    </div>
                    <div className="text-xs text-slate-400">
                      Gendanner 48% af din maks HP under kamp.
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={hero.gold < POTION_COST_GOLD}
                  onClick={onBuyPotion}
                  className="rpg-btn border border-emerald-400 bg-emerald-600/90 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-40 whitespace-nowrap font-mono-num"
                >
                  Køb · {POTION_COST_GOLD} Guld
                </button>
              </div>

              {/* Weapons */}
              <div>
                <h3 className="mb-2.5 flex items-center gap-2 font-display text-sm font-bold text-amber-200">
                  <Sword className="h-4 w-4" /> Våben
                </h3>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {WEAPONS.map((w) => {
                    const owned = hero.ownedWeapons.includes(w.id);
                    const equipped = hero.weaponId === w.id;
                    const canAfford = hero.gold >= w.costGold;
                    return (
                      <div
                        key={w.id}
                        className={`flex items-center justify-between gap-3 border p-3 ${
                          equipped
                            ? 'border-amber-400 bg-amber-500/10'
                            : 'border-[#342c4a] bg-[#191426]'
                        }`}
                      >
                        <div>
                          <div className="text-sm font-bold text-slate-100">{w.name}</div>
                          <div className="text-xs text-amber-300 font-mono-num">
                            +{w.atkBonus} ATK · +{w.critBonus}% Crit
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-400">{w.description}</div>
                        </div>
                        {equipped ? (
                          <span className="flex items-center gap-1 text-xs font-bold text-amber-300 whitespace-nowrap">
                            <Check className="h-3.5 w-3.5" /> Aktiv
                          </span>
                        ) : owned ? (
                          <button
                            type="button"
                            onClick={() => onEquipWeapon(w.id)}
                            className="rpg-btn border border-[#524673] bg-[#261f3b] px-3 py-1.5 text-xs font-bold text-slate-100 hover:border-amber-400 whitespace-nowrap"
                          >
                            Brug
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => onBuyWeapon(w.id)}
                            className="rpg-btn border border-amber-400 bg-amber-500 px-3 py-1.5 text-xs font-bold text-[#140e1a] hover:bg-amber-400 disabled:opacity-40 whitespace-nowrap font-mono-num"
                          >
                            {w.costGold} G
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Armors */}
              <div>
                <h3 className="mb-2.5 flex items-center gap-2 font-display text-sm font-bold text-sky-200">
                  <Shield className="h-4 w-4" /> Rustning
                </h3>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {ARMORS.map((a) => {
                    const owned = hero.ownedArmors.includes(a.id);
                    const equipped = hero.armorId === a.id;
                    const canAfford = hero.gold >= a.costGold;
                    return (
                      <div
                        key={a.id}
                        className={`flex items-center justify-between gap-3 border p-3 ${
                          equipped
                            ? 'border-sky-400 bg-sky-500/10'
                            : 'border-[#342c4a] bg-[#191426]'
                        }`}
                      >
                        <div>
                          <div className="text-sm font-bold text-slate-100">{a.name}</div>
                          <div className="text-xs text-sky-300 font-mono-num">
                            +{a.defBonus} DEF · +{a.hpBonus} HP
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-400">{a.description}</div>
                        </div>
                        {equipped ? (
                          <span className="flex items-center gap-1 text-xs font-bold text-sky-300 whitespace-nowrap">
                            <Check className="h-3.5 w-3.5" /> Aktiv
                          </span>
                        ) : owned ? (
                          <button
                            type="button"
                            onClick={() => onEquipArmor(a.id)}
                            className="rpg-btn border border-[#524673] bg-[#261f3b] px-3 py-1.5 text-xs font-bold text-slate-100 hover:border-sky-400 whitespace-nowrap"
                          >
                            Brug
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => onBuyArmor(a.id)}
                            className="rpg-btn border border-sky-400 bg-sky-500 px-3 py-1.5 text-xs font-bold text-[#0e1520] hover:bg-sky-400 disabled:opacity-40 whitespace-nowrap font-mono-num"
                          >
                            {a.costGold} G
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'upgrades' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-300">
                Træn dine evner permanent. Bemærk at prisen stiger for hvert trin.
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {ABILITY_UPGRADES.map((u) => {
                  const rank = hero.upgrades[u.id];
                  const cost = getUpgradeCurrentCost(hero, u.id);
                  const canAfford = hero.gold >= cost;
                  return (
                    <div
                      key={u.id}
                      className="flex flex-col justify-between gap-3 border border-[#342c4a] bg-[#191426] p-4"
                    >
                      <div>
                        <div className="flex items-baseline justify-between">
                          <span className="font-display text-base font-bold text-amber-200">
                            {u.name}
                          </span>
                          <span className="text-xs font-bold text-slate-400 font-mono-num">
                            Trin {rank}
                          </span>
                        </div>
                        <div className="mt-1 text-xs text-emerald-300 font-mono-num">
                          {u.effectPerRank} pr. trin
                        </div>
                        <p className="mt-1 text-xs text-slate-400">{u.description}</p>
                      </div>
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onBuyUpgrade(u.id)}
                        className="rpg-btn w-full border border-amber-400 bg-amber-500 py-2 text-xs font-bold text-[#140e1a] hover:bg-amber-400 disabled:opacity-40 font-mono-num"
                      >
                        Opgradér · {cost} Guld
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'lootbox' && (
            <div className="space-y-5">
              {/* Showcase Banner */}
              <div className="border-2 border-amber-400/80 bg-[#22192f] p-5 text-center">
                <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center border-2 border-amber-300 bg-amber-500/20 text-amber-300">
                  <Sparkles className="h-6 w-6" />
                </div>
                <h3 className="font-display text-lg font-bold text-amber-200">
                  Mystisk Skattekiste
                </h3>
                <p className="mx-auto mt-1 max-w-md text-xs text-slate-300">
                  Vind op til <strong className="text-amber-300">320 Guld (Gylden Jackpot)</strong>{' '}
                  eller sjældne runesten!
                </p>

                {/* Result / Spinning visual */}
                <div className="my-4 border border-[#443963] bg-[#120e1c] p-4">
                  {spinning ? (
                    <div className="font-display text-base font-bold text-amber-300">
                      Åbner skattekiste...
                    </div>
                  ) : lastLoot ? (
                    <div>
                      <div
                        className="font-display text-base font-bold"
                        style={{ color: lastLoot.color }}
                      >
                        {lastLoot.rarity}: {lastLoot.name}
                      </div>
                      {nearMissNote && (
                        <div className="mt-1 text-xs text-amber-200/90">{nearMissNote}</div>
                      )}
                    </div>
                  ) : (
                    <div className="text-xs text-slate-400">
                      Klar til at åbne — vælg betaling nedenfor.
                    </div>
                  )}
                </div>

                <div className="flex flex-col justify-center gap-3 sm:flex-row">
                  <button
                    type="button"
                    disabled={spinning || hero.gold < LOOTBOX_COST_GOLD}
                    onClick={() => handleLootboxRoll('gold')}
                    className="rpg-btn border-2 border-amber-300 bg-amber-500 px-5 py-2.5 text-sm font-bold text-[#140e1a] hover:bg-amber-400 disabled:opacity-40 whitespace-nowrap font-mono-num"
                  >
                    Åbn for {LOOTBOX_COST_GOLD} Guld
                  </button>
                  <button
                    type="button"
                    disabled={spinning || hero.crystals < LOOTBOX_COST_CRYSTALS}
                    onClick={() => handleLootboxRoll('crystals')}
                    className="rpg-btn border-2 border-sky-300 bg-sky-500 px-5 py-2.5 text-sm font-bold text-[#0c1622] hover:bg-sky-400 disabled:opacity-40 whitespace-nowrap font-mono-num"
                  >
                    Åbn for {LOOTBOX_COST_CRYSTALS} Krystaller
                  </button>
                </div>
              </div>

              {/* Tiny fine-print drop rates (just like real F2P games!) */}
              <div className="border border-[#342c4a] bg-[#151121] p-3.5">
                <div className="mb-2 text-xs font-semibold text-slate-400">
                  Indhold &amp; sandsynligheder
                </div>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 text-xs font-mono-num">
                  {LOOTBOX_ENTRIES.map((entry) => (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between border-b border-[#252038] py-1"
                    >
                      <span style={{ color: entry.color }}>{entry.name}</span>
                      <span className="text-slate-400">
                        {Math.round(entry.probability * 100)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'crystals' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-300">
                Veksle Guld til Krypt-Krystaller. Krystaller bruges til hurtig Energi-genopfyldning,
                Streak-redning og Skattekister.
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {CRYSTAL_PACKS.map((pack) => {
                  const canAfford = hero.gold >= pack.goldCost;
                  return (
                    <div
                      key={pack.id}
                      className={`flex flex-col justify-between gap-3 border-2 p-4 ${
                        pack.highlight
                          ? 'border-amber-400 bg-[#231b32]'
                          : 'border-[#382f52] bg-[#181326]'
                      }`}
                    >
                      <div>
                        <div className="text-[11px] font-bold text-amber-300">
                          {pack.bonusText}
                        </div>
                        <div className="mt-1 font-display text-lg font-bold text-sky-200 font-mono-num">
                          {pack.crystals} Krystaller
                        </div>
                        <div className="text-xs text-slate-400">{pack.label}</div>
                      </div>
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onBuyCrystalPack(pack)}
                        className="rpg-btn w-full border border-sky-400 bg-sky-500 py-2 text-xs font-bold text-[#0c1622] hover:bg-sky-400 disabled:opacity-40 font-mono-num"
                      >
                        Køb · {pack.goldCost} Guld
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
