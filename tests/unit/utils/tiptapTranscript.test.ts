import { Editor, Extension } from "@tiptap/core";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import type { DecorationSet } from "@tiptap/pm/view";
import { afterEach, describe, expect, it } from "vitest";
import type { StoredSegment } from "../../../app/types/storedSegments";
import {
    buildTranscriptDocContent,
    buildTranscriptTurns,
    createKeywordHighlightPlugin,
    createSegmentOwnershipPlugin,
    keywordPluginKey,
    SpeakerTurnNode,
    TranscriptDocNode,
    TranscriptSegmentNode,
    TranscriptTextNode,
} from "../../../app/utils/tiptapTranscript";

function segment(
    id: string,
    speaker: string,
    text: string,
    start: number,
): StoredSegment {
    return {
        id,
        transcriptionId: "t1",
        speaker,
        text,
        start,
        end: start + 2,
    };
}

const segments: StoredSegment[] = [
    segment("s1", "A", "Der Regierungsrat tagt.", 0),
    segment("s2", "A", "Die Sitzung ist eröffnet.", 2),
    segment("s3", "B", "Danke, Herr Präsident.", 4),
];

const displayName = (speakerId: string | undefined) => `Person ${speakerId}`;

const TranscriptPlugins = Extension.create({
    name: "transcriptPlugins",
    addProseMirrorPlugins() {
        return [createSegmentOwnershipPlugin(), createKeywordHighlightPlugin()];
    },
});

let editor: Editor | undefined;

function createEditor(): Editor {
    editor = new Editor({
        element: document.createElement("div"),
        extensions: [
            TranscriptDocNode,
            TranscriptTextNode,
            SpeakerTurnNode,
            TranscriptSegmentNode,
            TranscriptPlugins,
        ],
        content: buildTranscriptDocContent(segments, displayName),
    });
    return editor;
}

function segmentNodes(doc: ProseMirrorNode): ProseMirrorNode[] {
    const nodes: ProseMirrorNode[] = [];
    doc.descendants((node) => {
        if (node.type.name === "transcriptSegment") {
            nodes.push(node);
        }
    });
    return nodes;
}

afterEach(() => {
    editor?.destroy();
    editor = undefined;
});

describe("buildTranscriptTurns", () => {
    it("merges consecutive segments of one speaker into one turn", () => {
        const turns = buildTranscriptTurns(segments);

        expect(turns.map((turn) => turn.speaker)).toEqual(["A", "B"]);
        expect(turns[0]?.segments.map((s) => s.id)).toEqual(["s1", "s2"]);
    });

    it("keeps one turn per segment when merging is off", () => {
        expect(buildTranscriptTurns(segments, false)).toHaveLength(3);
    });
});

describe("transcript TipTap schema", () => {
    it("loads the built document into an editor", () => {
        const doc = createEditor().state.doc;

        expect(doc.childCount).toBe(2);
        expect(doc.child(0).attrs).toMatchObject({
            speaker: "A",
            speakerName: "Person A",
            startTime: 0,
            endTime: 4,
            lastSegmentId: "s2",
        });
        expect(segmentNodes(doc).map((node) => node.attrs.segmentId)).toEqual([
            "s1",
            "s2",
            "s3",
        ]);
        expect(doc.child(0).textContent).toBe(
            "Der Regierungsrat tagt. Die Sitzung ist eröffnet.",
        );
    });

    it("renders speaker label, segment ids and time codes", () => {
        const html = createEditor().getHTML();

        expect(html).toContain('data-speaker="A"');
        expect(html).toContain('data-segment-id="s3"');
        expect(html).toContain("Person B");
        expect(html).toContain('data-insert-after="s2"');
    });

    it("gives an id-less segment to its neighbour", () => {
        const instance = createEditor();
        const firstTurnEnd = instance.state.doc.child(0).nodeSize - 1;

        instance.commands.insertContentAt(firstTurnEnd, {
            type: "transcriptSegment",
            content: [{ type: "text", text: " Nachtrag" }],
        });

        const nodes = segmentNodes(instance.state.doc);
        expect(nodes.map((node) => node.attrs.segmentId)).toEqual([
            "s1",
            "s2",
            "s3",
        ]);
        expect(nodes[1]?.textContent).toBe(
            "Die Sitzung ist eröffnet. Nachtrag",
        );
    });

    it("decorates vocabulary terms as whole words", () => {
        const instance = createEditor();
        instance.view.dispatch(
            instance.state.tr.setMeta(keywordPluginKey, ["Sitzung", "tag"]),
        );

        const decorations = keywordPluginKey
            .get(instance.state)
            ?.props.decorations?.call(
                keywordPluginKey.get(instance.state),
                instance.state,
            ) as DecorationSet;
        const found = decorations.find();

        expect(found).toHaveLength(1);
        expect(
            instance.state.doc.textBetween(found[0]?.from ?? 0, found[0]?.to),
        ).toBe("Sitzung");
    });
});
