<script lang="ts" setup>
import type { TableColumn } from "@nuxt/ui";
import type { Column } from "@tanstack/vue-table";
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

const UButton = resolveComponent("UButton");

const sorting = ref([{ id: "updatedAt", desc: true }]);

const SORT_ICONS = {
    asc: "i-lucide-arrow-up-narrow-wide",
    desc: "i-lucide-arrow-down-wide-narrow",
    none: "i-lucide-arrow-up-down",
};

const dateColumnClass = {
    th: "hidden sm:table-cell w-[150px]",
    td: "hidden sm:table-cell w-[150px] tabular-nums text-muted",
};

function sortableHeader(label: string) {
    return ({ column }: { column: Column<StoredTranscription> }) =>
        h(UButton, {
            label: t(label),
            color: "neutral",
            variant: "ghost",
            size: "xs",
            class: "-mx-2.5 uppercase tracking-wider",
            trailingIcon: SORT_ICONS[column.getIsSorted() || "none"],
            onClick: column.getToggleSortingHandler(),
        });
}

const columns: TableColumn<StoredTranscription>[] = [
    {
        accessorKey: "name",
        header: sortableHeader("transcription.table.name"),
        sortingFn: "alphanumeric",
    },
    {
        accessorKey: "createdAt",
        header: sortableHeader("transcription.table.createdAt"),
        cell: ({ row }) => formatDate(row.original.createdAt),
        meta: { class: dateColumnClass },
    },
    {
        accessorKey: "updatedAt",
        header: sortableHeader("transcription.table.updatedAt"),
        cell: ({ row }) => formatDate(row.original.updatedAt),
        meta: { class: dateColumnClass },
    },
    {
        id: "actions",
        meta: { class: { th: "w-[84px]", td: "text-right" } },
    },
];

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
        <UTable
            v-model:sorting="sorting"
            :sorting-options="{ enableSortingRemoval: false }"
            :data="props.transcriptions ?? []"
            :columns="columns"
            :ui="{
                thead: 'bg-muted',
                th: 'px-5 py-2.5 text-[0.72rem] font-medium text-dimmed',
                td: 'px-5 py-3 text-[0.88rem]',
                tr: 'cursor-pointer',
            }"
            @select="(_event, row) => navigateTo(`/transcription/${row.original.id}`)"
        >
            <template #name-cell="{ row }">
                <div class="flex min-w-0 items-center gap-3">
                    <span
                        class="grid size-7.5 flex-none place-items-center rounded-lg bg-(--ui-primary-soft) text-(--ui-primary-strong)"
                    >
                        <UIcon name="i-lucide-file-audio" class="size-4" />
                    </span>
                    <NuxtLink
                        :to="`/transcription/${row.original.id}`"
                        class="truncate font-medium text-default"
                        :title="row.original.name"
                    >
                        {{ row.original.name }}
                    </NuxtLink>
                </div>
            </template>
            <template #actions-cell="{ row }">
                <UButton
                    icon="i-lucide-trash-2"
                    variant="ghost"
                    color="error"
                    size="sm"
                    :title="t('transcription.actions.delete')"
                    @click.stop="handleDeleteClick(row.original.id)"
                />
            </template>
            <template #empty>
                <div class="py-10 text-center text-muted">
                    <UIcon
                        name="i-lucide-file-text"
                        class="mx-auto mb-2 size-10 opacity-50"
                    />
                    <p>{{ t("transcription.noTranscriptionsFound") }}</p>
                    <p class="mt-1 text-sm text-dimmed">
                        {{ t("ui.emptyState.description") }}
                    </p>
                </div>
            </template>
        </UTable>
    </UCard>
</template>
