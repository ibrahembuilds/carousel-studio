"use client";

import type Konva from "konva";
import { Image as KImage, Rect, Text } from "react-konva";
import type { Layer as LayerType, ShapeLayer } from "@/lib/templates/schema";
import { useImage } from "./useImage";

type Props = {
  layer: LayerType;
  isEditing: boolean;
  onSelect: () => void;
  onChange: (patch: Partial<LayerType>) => void;
  onEditText: () => void;
  onDragMove?: (e: Konva.KonvaEventObject<DragEvent>) => void;
  onDragEnd?: (e: Konva.KonvaEventObject<DragEvent>) => void;
};

function shapeCornerRadius(layer: ShapeLayer): number {
  if (layer.shape === "circle") return Math.min(layer.width, layer.height) / 2;
  return layer.cornerRadius;
}

function coverCrop(image: HTMLImageElement | undefined, width: number, height: number) {
  if (!image?.naturalWidth || !image.naturalHeight) return undefined;
  const imageRatio = image.naturalWidth / image.naturalHeight;
  const boxRatio = width / height;
  if (imageRatio > boxRatio) {
    const cropWidth = image.naturalHeight * boxRatio;
    return { x: (image.naturalWidth - cropWidth) / 2, y: 0, width: cropWidth, height: image.naturalHeight };
  }
  const cropHeight = image.naturalWidth / boxRatio;
  return { x: 0, y: (image.naturalHeight - cropHeight) / 2, width: image.naturalWidth, height: cropHeight };
}

export function LayerNode({ layer, isEditing, onSelect, onChange, onEditText, onDragMove, onDragEnd }: Props) {
  const image = useImage(layer.type === "image" ? layer.src : undefined);

  const common = {
    id: layer.id,
    x: layer.x,
    y: layer.y,
    rotation: layer.rotation,
    opacity: layer.opacity,
    draggable: !layer.locked,
    onClick: onSelect,
    onTap: onSelect,
    onDragStart: onSelect,
    onDragMove,
    onDragEnd: (e: Konva.KonvaEventObject<DragEvent>) => {
      if (onDragEnd) {
        onDragEnd(e);
      } else {
        onChange({ x: Math.round(e.target.x()), y: Math.round(e.target.y()) });
      }
    },
    onTransformEnd: (e: Konva.KonvaEventObject<Event>) => {
      const node = e.target;
      const scaleX = node.scaleX();
      const scaleY = node.scaleY();
      node.scaleX(1);
      node.scaleY(1);
      onChange({
        x: Math.round(node.x()),
        y: Math.round(node.y()),
        width: Math.max(10, Math.round(layer.width * scaleX)),
        height: Math.max(10, Math.round(layer.height * scaleY)),
        rotation: Math.round(node.rotation()),
      });
    },
  };

  if (layer.type === "text") {
    return (
      <Text
        {...common}
        visible={!isEditing}
        width={layer.width}
        height={layer.height}
        text={layer.text}
        fontFamily={layer.fontFamily}
        fontSize={layer.fontSize}
        fontStyle={layer.fontStyle}
        fill={layer.fill}
        align={layer.align}
        lineHeight={layer.lineHeight}
        wrap="word"
        onDblClick={onEditText}
        onDblTap={onEditText}
      />
    );
  }

  if (layer.type === "image") {
    return (
      <KImage
        {...common}
        image={image}
        width={layer.width}
        height={layer.height}
        crop={coverCrop(image, layer.width, layer.height)}
        cornerRadius={layer.cornerRadius}
      />
    );
  }

  return (
    <Rect
      {...common}
      width={layer.width}
      height={layer.height}
      fill={layer.fill}
      stroke={layer.stroke}
      strokeWidth={layer.strokeWidth}
      cornerRadius={shapeCornerRadius(layer)}
    />
  );
}
