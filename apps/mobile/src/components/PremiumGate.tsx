import type { PremiumFeature } from "@movesbook/core";
import { Button, Box, Divider, Heading, Muted, Row, Sheet, Text, useTheme } from "@movesbook/design";
import { useState } from "react";
import { useMachine } from "../lib/useMachine";
import { paywallMachine } from "@movesbook/core";
import { useBook } from "../providers/AppProvider";

const TIERS = [
  { id: "monthly" as const, label: "Monthly", price: "$4.99" },
  { id: "yearly" as const, label: "Yearly", price: "$39.99" },
  { id: "lifetime" as const, label: "Lifetime", price: "$79.99" },
];

/**
 * Entitlement lives in the book, so a feature never has to know about billing.
 * The machine only owns the sheet's lifecycle.
 */
export function usePremium(): { entitled: boolean; request: (feature: PremiumFeature) => void } {
  const { book } = useBook();
  const [snapshot, send] = useMachine(paywallMachine);
  const [requested, setRequested] = useState<PremiumFeature | null>(null);
  const entitled =
    book.settings.premium === "premium" ||
    (book.settings.premium === "trial" &&
      Boolean(book.settings.trialEndsAt) &&
      book.settings.trialEndsAt! >= book.profile.startedAt);

  return {
    entitled: entitled || snapshot.context.entitled,
    request: (feature) => {
      if (entitled) return;
      setRequested(feature);
      send({ type: "REQUEST", feature });
    },
  };
}

export function PaywallSheet({
  open,
  onClose,
  feature,
}: {
  open: boolean;
  onClose: () => void;
  feature: string | null;
}) {
  const { colors } = useTheme();
  const [snapshot, send] = useMachine(paywallMachine);
  const [tier, setTier] = useState<"monthly" | "yearly" | "lifetime">("yearly");

  return (
    <Sheet
      open={open}
      onClose={() => {
        send({ type: "DISMISS" });
        onClose();
      }}
      title="Premium tools"
      footer={
        <Button
          full
          size="lg"
          label={snapshot.matches("activating") ? "Activating…" : "Start 14 days free"}
          loading={snapshot.matches("activating")}
          onPress={() => send({ type: "ACTIVATE" })}
        />
      }
    >
      <Box gap="3">
        <Muted>
          {feature
            ? `“${feature}” is part of the premium toolkit. The core book stays free forever.`
            : "The core book stays free forever."}
        </Muted>
        <Divider />
        {TIERS.map((option) => {
          const active = tier === option.id;
          return (
            <Row
              key={option.id}
              justify="space-between"
              align="center"
              p="3"
              radius="md"
              style={{
                borderWidth: 1,
                borderColor: active ? colors.accent : colors.border,
              }}
            >
              <Box gap="1">
                <Text variant="subheading" weight="700">{option.label}</Text>
                <Muted>{option.id === "lifetime" ? "Own it forever. Like a move." : "Cancel anytime"}</Muted>
              </Box>
              <Row gap="3" align="center">
                <Heading>{option.price}</Heading>
                <Button
                  label={active ? "Selected" : "Choose"}
                  size="sm"
                  variant={active ? "primary" : "secondary"}
                  onPress={() => {
                    setTier(option.id);
                    send({ type: "CHOOSE_TIER", tier: option.id });
                  }}
                />
              </Row>
            </Row>
          );
        })}
        <Muted>No card required for the trial. This build does not process payments.</Muted>
      </Box>
    </Sheet>
  );
}
