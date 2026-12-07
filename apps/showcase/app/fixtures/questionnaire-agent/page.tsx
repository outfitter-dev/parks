import { QuestionnaireAgentFixture } from "./questionnaire-agent-fixture";

export default function QuestionnaireAgentPage() {
  return (
    <section className="mx-auto grid max-w-lg gap-6 p-6">
      <h1 className="text-xl font-semibold">Questionnaire agent fixture</h1>
      <p className="text-muted-foreground text-sm">
        This fixture uses sample answers and never saves or sends them.
      </p>
      <QuestionnaireAgentFixture />
    </section>
  );
}
