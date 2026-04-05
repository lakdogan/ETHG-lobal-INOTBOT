"use client";

import { InotrobotStoreForm } from "@/components/inotrobot/forms/inotrobot-store-form";
import { useInotrobotSimulatorStore } from "@/stores/inotrobot-simulator-store";

export function InotrobotAddStoreView() {
  const addStore = useInotrobotSimulatorStore((state) => state.addStore);
  const setView = useInotrobotSimulatorStore((state) => state.setView);

  return (
    <InotrobotStoreForm
      description="Create a merchant store, define the product URL extension, choose sale or giveaway, and configure price, stock, and purchase or claim limits from the UML flow."
      onCancel={() => setView("manage-stores")}
      onSubmit={async (input) => {
        await addStore(input);
      }}
      submitLabel="Create Store"
      title="Add Store"
    />
  );
}
