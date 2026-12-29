"use client";

import { type ReactElement, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { FillOptions, type FillOptionsProps } from "./fill-options";

export type DayActionsDrawerProps = FillOptionsProps & {
  isOpen: boolean;
  onClose: () => void;
  onSaveTemplate: (name: string) => void;
};

/** Less frequent actions on a day that already has foods. */
export function DayActionsDrawer({
  isOpen,
  onClose,
  onSaveTemplate,
  ...fill
}: DayActionsDrawerProps): ReactElement {
  const [name, setName] = useState("");
  return (
    <Drawer open={isOpen} onOpenChange={(open) => !open && onClose()} showSwipeHandle>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle className="text-lg">Lấy món hoặc lưu mẫu</DrawerTitle>
          <DrawerDescription>Món đã có trong ngày được giữ nguyên.</DrawerDescription>
        </DrawerHeader>
        <div className="flex flex-col gap-5 overflow-y-auto p-4 pb-8">
          <FillOptions {...fill} />
          <form
            className="flex flex-col gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              onSaveTemplate(name.trim());
              setName("");
            }}
          >
            <Label htmlFor="template-name">Lưu ngày này thành mẫu</Label>
            <div className="flex gap-2">
              <Input
                id="template-name"
                value={name}
                maxLength={40}
                onChange={(event) => setName(event.target.value)}
                placeholder="Ví dụ: Ngày tập"
                className="h-12 text-base"
              />
              <Button type="submit" className="h-12 px-5 text-base" disabled={name.trim() === ""}>
                Lưu
              </Button>
            </div>
          </form>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
