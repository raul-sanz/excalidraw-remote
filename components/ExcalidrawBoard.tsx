"use client";

import { Excalidraw, MainMenu } from "@excalidraw/excalidraw";
import "@excalidraw/excalidraw/index.css";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Props = { initialData?: any; onChange?: any; onLibraryChange?: any };

// Fuera del componente: si el JSX del menú se recraeara en cada render,
// su identidad nueva rompería la memoización de Excalidraw y dispararía
// onChange (y un guardado) en bucle.
const menu = (
  <MainMenu>
    <MainMenu.DefaultItems.SaveAsImage />
    <MainMenu.DefaultItems.SearchMenu />
    <MainMenu.DefaultItems.ClearCanvas />
    <MainMenu.Separator />
    <MainMenu.DefaultItems.ToggleTheme />
    <MainMenu.DefaultItems.ChangeCanvasBackground />
  </MainMenu>
);

export default function ExcalidrawBoard({
  initialData,
  onChange,
  onLibraryChange,
}: Props) {
  return (
    <Excalidraw
      initialData={initialData}
      onChange={onChange}
      onLibraryChange={onLibraryChange}
    >
      {menu}
    </Excalidraw>
  );
}
