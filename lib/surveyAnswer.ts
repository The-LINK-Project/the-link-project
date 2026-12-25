/** A survey answer as words, for the review screen and the admin results. Null means skipped. */
export function answerText(
    question: SurveyQuestion,
    answer: SurveyAnswer | undefined,
): string | null {
    if (!answer) return null;
    switch (question.kind) {
        case "single": {
            if (answer.kind !== "single") return null;
            const option = question.options.find(
                (item) => item.value === answer.value,
            );
            if (!option) return null;
            return option.isOther && answer.otherText
                ? `${option.label}: ${answer.otherText}`
                : option.label;
        }
        case "scale": {
            if (answer.kind !== "scale") return null;
            return question.labels[answer.value - 1] ?? null;
        }
        case "rating": {
            if (answer.kind !== "rating") return null;
            return String(answer.value);
        }
        case "multi": {
            if (answer.kind !== "multi" || answer.values.length === 0)
                return null;
            return answer.values
                .map((value) => {
                    const option = question.options.find(
                        (item) => item.value === value,
                    );
                    if (!option) return value;
                    return option.isOther && answer.otherText
                        ? `${option.label}: ${answer.otherText}`
                        : option.label;
                })
                .join(", ");
        }
        case "split": {
            if (answer.kind !== "split") return null;
            return `${question.leftLabel}: ${answer.left} ${question.unit} · ${question.rightLabel}: ${answer.right} ${question.unit}`;
        }
        case "text": {
            if (answer.kind !== "text" || !answer.text.trim()) return null;
            return answer.text;
        }
    }
}
