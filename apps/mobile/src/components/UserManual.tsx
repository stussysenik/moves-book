import { Body, Divider, Row, Text } from "@movesbook/design";
import { View } from "react-native";

const LINES: { title: string; body: string }[] = [
  {
    title: "The book is a mirror",
    body: "It never invents a move, a level or a trend. Every number in it came from you.",
  },
  {
    title: "Levels fade when you stop",
    body: "Recent work counts more than old work. A move you haven't touched slides a little each day — that is the book being honest, not mean.",
  },
  {
    title: "Every kind of day counts",
    body: "Training, battle, conditioning or rest — you pick the kind. Rest is a kind, not the absence of one.",
  },
  {
    title: "Links connect your moves",
    body: "A link is two moves that flow together. Links open once you own two moves, and each link keeps its own level.",
  },
  {
    title: "The book stays on this device",
    body: "Nothing leaves unless you export a file yourself. There is no account, no feed and no audience.",
  },
];

/**
 * Five plain lines about how the book works — the manual the reference points
 * at from Settings and Profile. Shared so the two screens can never drift.
 */
export function UserManual() {
  return (
    <View>
      {LINES.map((line, index) => (
        <View key={line.title}>
          {index > 0 ? <Divider /> : null}
          <Row gap="3" align="flex-start" py="3">
            <Text variant="numeric" color="textFaint" style={{ width: 24 }}>
              {index + 1}
            </Text>
            <View style={{ flex: 1, gap: 4 }}>
              <Body weight="600">{line.title}</Body>
              <Text variant="bodySm" color="textMuted">
                {line.body}
              </Text>
            </View>
          </Row>
        </View>
      ))}
    </View>
  );
}
