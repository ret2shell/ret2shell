import type { Milestone } from "@models/milestone";
import { t } from "@storage/theme";
import { useMutation, useQuery } from "@tanstack/solid-query";
import { createMemo } from "solid-js";
import api, { api_root, handleHttpError, inflyClient, safeJson, toastSuccess } from ".";
import { getSelfSolves } from "./game";

export async function getMilestones(game_id: number) {
  return await api.get(`${api_root}/game/${game_id}/milestone`).json<Milestone[]>();
}

export type GridPosition = { col: number; row: number };
export type GameLayout = {
  challenges: Record<string, GridPosition>;
  milestones: Record<string, GridPosition>;
};

function layoutKey(gameId: number) {
  return ["game", gameId, "layout"];
}

export function useGameLayout(gameId: () => number) {
  return useQuery(
    () => ({
      queryKey: layoutKey(gameId()),
      queryFn: async () => await api.get(`${api_root}/game/${gameId()}/layout`).json<GameLayout>(),
    }),
    () => inflyClient
  );
}

export function useUpdateLayoutMutation() {
  return useMutation(
    () => ({
      mutationFn: async ({ gameId, delta }: { gameId: number; delta: GameLayout }) =>
        await api
          .patch(`${api_root}/game/${gameId}/layout`, { json: delta })
          .json<{ layout: GameLayout; updated: number }>(),
      onSuccess: ({ layout }, { gameId }) => {
        inflyClient.setQueryData(layoutKey(gameId), layout);
      },
    }),
    () => inflyClient
  );
}

/** How many of the `total` prerequisites must be solved for an unlock: `0`
 * means all of them, any positive limit is capped at the total so the
 * requirement can never become unsatisfiable. Mirrors the backend's
 * `required_prerequisite_count`. */
export function requiredPrerequisiteCount(unlockLimit: number, total: number) {
  return unlockLimit <= 0 ? total : Math.min(unlockLimit, total);
}

/** Milestones whose unlock requirement is met by `solved`: enough of the
 * prerequisites (see `unlock_limit`) are present. Milestones without
 * prerequisites are never achieved, mirroring the backend scoring. */
export function achievedMilestones(milestones: Milestone[], solved: Set<number>) {
  return milestones.filter((milestone) => {
    const total = milestone.prerequisites.length;
    if (total === 0) return false;
    const required = requiredPrerequisiteCount(milestone.unlock_limit, total);
    return milestone.prerequisites.filter((id) => solved.has(id)).length >= required;
  });
}

/** Fetches the fresh milestone/solve state and returns the milestones that
 * became achieved since `beforeSolved` (a solved-challenge-id set) was
 * captured. */
export async function fetchNewlyAchievedMilestones(game_id: number, beforeSolved: Set<number>) {
  const [milestones, solves] = await Promise.all([getMilestones(game_id), getSelfSolves(game_id)]);
  const before = new Set(achievedMilestones(milestones, beforeSolved).map((milestone) => milestone.id));
  const solved = new Set(solves.map((submission) => submission.challenge_id));
  return achievedMilestones(milestones, solved).filter((milestone) => !before.has(milestone.id));
}

export function useMilestones({
  game_id,
  enabled,
  onError,
}: {
  game_id: () => number;
  enabled?: () => boolean;
  onError?: (err: Error) => boolean;
}) {
  const keys = createMemo(() => ["game", game_id(), "milestone", "list"]);
  return useQuery(
    () => ({
      queryKey: keys(),
      queryFn: async () => await getMilestones(game_id()),
      enabled: enabled?.(),
      throwOnError: (err: Error) => {
        handleHttpError(err, t("challenge.milestone.errors.fetchList.title"));
        return onError?.(err) ?? false;
      },
    }),
    () => inflyClient
  );
}

export async function createMilestone(game_id: number, milestone: Milestone) {
  return await api.post(`${api_root}/game/${game_id}/milestone`, { json: milestone }).json<Milestone>();
}

export function useCreateMilestoneMutation(props: {
  silenced?: boolean;
  onSuccess?: (milestone: Milestone) => void;
  onError?: (err: Error) => void;
}) {
  return useMutation(() => ({
    mutationFn: (req: { game_id: number; milestone: Milestone }) => createMilestone(req.game_id, req.milestone),
    onSuccess: (data: Milestone) => {
      if (!props.silenced) {
        toastSuccess(t("general.actions.create.status.success"));
        inflyClient.invalidateQueries({ queryKey: ["game", data.game_id, "milestone"] });
      }
      props.onSuccess?.(data);
    },
    onError: (err: Error) => {
      if (!props.silenced) {
        handleHttpError(err, t("general.actions.create.status.fail"));
      }
      props.onError?.(err);
    },
  }));
}

export async function updateMilestone(game_id: number, milestone: Milestone) {
  return await api
    .patch(`${api_root}/game/${game_id}/milestone/${milestone.id}`, { json: milestone })
    .json<Milestone>();
}

export function useUpdateMilestoneMutation(
  props: { silenced?: boolean; onSuccess?: (milestone: Milestone) => void; onError?: (err: Error) => void } = {}
) {
  return useMutation(() => ({
    mutationFn: (req: { game_id: number; milestone: Milestone }) => updateMilestone(req.game_id, req.milestone),
    onSuccess: (data: Milestone) => {
      if (!props.silenced) {
        toastSuccess(t("general.actions.save.status.success"));
        inflyClient.invalidateQueries({ queryKey: ["game", data.game_id, "milestone"] });
      }
      props.onSuccess?.(data);
    },
    onError: (err: Error) => {
      if (!props.silenced) {
        handleHttpError(err, t("general.actions.save.status.fail"));
      }
      props.onError?.(err);
    },
  }));
}

export async function deleteMilestone(game_id: number, milestone_id: number) {
  return await safeJson(api.delete(`${api_root}/game/${game_id}/milestone/${milestone_id}`).json<void>());
}

export function useDeleteMilestoneMutation(props: {
  silenced?: boolean;
  onSuccess?: () => void;
  onError?: (err: Error) => void;
}) {
  return useMutation(() => ({
    mutationFn: (req: { game_id: number; milestone_id: number }) => deleteMilestone(req.game_id, req.milestone_id),
    onSuccess: (_data, variables) => {
      if (!props.silenced) {
        toastSuccess(t("general.actions.delete.status.success"));
        inflyClient.invalidateQueries({ queryKey: ["game", variables.game_id, "milestone"] });
      }
      props.onSuccess?.();
    },
    onError: (err: Error) => {
      if (!props.silenced) {
        handleHttpError(err, t("general.actions.delete.status.fail"));
      }
      props.onError?.(err);
    },
  }));
}
