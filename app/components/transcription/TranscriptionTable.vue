<script lang="ts" setup>
import type { StoredTranscription } from "~/types/storedTranscription";

const props = defineProps<{
    transcriptions?: StoredTranscription[];
}>();

const emit = defineEmits<{
    delete: [id: string];
}>();

const { t } = useI18n();
const { formatDate } = useDateFormatter();
const { openDialog } = useDialog();

type SortKey = "name" | "createdAt" | "updatedAt";

const sort = ref<{ key: SortKey; desc: boolean }>();

const columns: { key: SortKey; label: string; class?: string }[] = [
    { key: "name", label: "transcription.table.name" },
    {
        key: "createdAt",
        label: "transcription.table.createdAt",
        class: "hidden sm:flex",
    },
    {
        key: "updatedAt",
        label: "transcription.table.updatedAt",
        class: "hidden sm:flex",
    },
];

const sortedTranscriptions = computed(() => {
    const current = sort.value;
    if (!current || !props.transcriptions) {
        return props.transcriptions;
    }
    const direction = current.desc ? -1 : 1;
    return props.transcriptions.toSorted((a, b) => {
        const order =
            current.key === "name"
                ? a.name.localeCompare(b.name, undefined, { numeric: true })
                : a[current.key].getTime() - b[current.key].getTime();
        return order * direction;
    });
});

function toggleSort(key: SortKey): void {
    sort.value =
        sort.value?.key === key
            ? { key, desc: !sort.value.desc }
            : { key, desc: key !== "name" };
}

function sortIcon(key: SortKey): string {
    if (sort.value?.key !== key) {
        return "i-lucide-chevrons-up-down";
    }
    return sort.value.desc ? "i-lucide-arrow-down" : "i-lucide-arrow-up";
}

const rowGrid =
    "grid grid-cols-[minmax(0,1fr)_84px] items-center gap-3 sm:grid-cols-[minmax(0,1fr)_150px_150px_84px]";

/**
 * Asks for confirmation before deleting a transcription.
 *
 * @param transcriptionId - Transcription to delete.
 */
function handleDeleteClick(transcriptionId: string): void {
    openDialog({
        title: t("transcription.delete.title"),
        message: t("transcription.delete.confirmation"),
        onSubmit: () => emit("delete", transcriptionId),
    });
}
</script>

<template>
    <UCard class="overflow-hidden" :ui="{ body: 'p-0 sm:p-0' }">
        <div
            class="border-b border-default bg-muted px-5 py-2.5 text-[0.72rem] font-medium uppercase tracking-wider text-dimmed"
            :class="rowGrid"
        >
            <button
                v-for="column in columns"
                :key="column.key"
                type="button"
                class="flex cursor-pointer items-center gap-1 text-left hover:text-default"
                :class="[column.class, { 'text-default': sort?.key === column.key }]"
                @click="toggleSort(column.key)"
            >
                {{ t(column.label) }}
                <UIcon :name="sortIcon(column.key)" class="size-3.5" />
            </button>
            <div />
        </div>

        <div
            v-if="!props.transcriptions?.length"
            class="px-5 py-10 text-center text-muted"
        >
            <UIcon
                name="i-lucide-file-text"
                class="mx-auto mb-2 size-10 opacity-50"
            />
            <p>{{ t("transcription.noTranscriptionsFound") }}</p>
            <p class="mt-1 text-sm text-dimmed">
                {{ t("ui.emptyState.description") }}
            </p>
        </div>

        <NuxtLink
            v-for="transcription in sortedTranscriptions"
            :key="transcription.id"
            :to="`/transcription/${transcription.id}`"
            class="border-b border-default px-5 py-3 text-[0.88rem] transition-colors last:border-b-0 hover:bg-muted"
            :class="rowGrid"
        >
            <div class="flex min-w-0 items-center gap-3">
                <span
                    class="grid size-7.5 flex-none place-items-center rounded-lg bg-(--ui-primary-soft) text-(--ui-primary-strong)"
                >
                    <UIcon name="i-lucide-file-audio" class="size-4" />
                </span>
                <span
                    class="truncate font-medium"
                    :title="transcription.name"
                >
                    {{ transcription.name }}
                </span>
            </div>
            <div
                class="hidden tabular-nums text-muted sm:block"
            >
                {{ formatDate(transcription.createdAt) }}
            </div>
            <div
                class="hidden tabular-nums text-muted sm:block"
            >
                {{ formatDate(transcription.updatedAt) }}
            </div>
            <div class="flex justify-end gap-1">
                <UButton
                    icon="i-lucide-trash-2"
                    variant="ghost"
                    color="error"
                    size="sm"
                    :title="t('transcription.actions.delete')"
                    @click.prevent.stop="handleDeleteClick(transcription.id)"
                />
            </div>
        </NuxtLink>
    </UCard>
</template>
