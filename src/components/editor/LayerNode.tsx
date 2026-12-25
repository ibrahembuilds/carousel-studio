"use client";

import type Konva from "konva";
import { Group, Image as KImage, Rect, Text } from "react-konva";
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

  if (layer.visible === false) return null;

  const shadowProps = layer.shadow
    ? { shadowColor: layer.shadow.color, shadowBlur: layer.shadow.blur, shadowOffsetX: layer.shadow.offsetX, shadowOffsetY: layer.shadow.offsetY, shadowEnabled: true }
    : {};

  const common = {
    id: layer.id,
    x: layer.x,
    y: layer.y,
    rotation: layer.rotation,
    opacity: layer.opacity,
    scaleX: layer.flipX ? -1 : 1,
    scaleY: layer.flipY ? -1 : 1,
    offsetX: layer.flipX ? layer.width : 0,
    offsetY: layer.flipY ? layer.height : 0,
    draggable: !layer.locked,
    ...shadowProps,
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
      const scaleX = Math.abs(node.scaleX());
      const scaleY = Math.abs(node.scaleY());
      node.scaleX(layer.flipX ? -1 : 1);
      node.scaleY(layer.flipY ? -1 : 1);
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
    let displayText = layer.text;
    if (layer.textTransform === "uppercase") displayText = displayText.toUpperCase();
    else if (layer.textTransform === "lowercase") displayText = displayText.toLowerCase();
    else if (layer.textTransform === "capitalize") displayText = displayText.replace(/\b\w/g, (c) => c.toUpperCase());

    const textNode = (
      <Text
        {...(layer.textBg ? {} : common)}
        {...(layer.textBg ? { onDblClick: onEditText, onDblTap: onEditText } : {})}
        visible={!isEditing}
        width={layer.width}
        height={layer.height}
        text={displayText}
        fontFamily={layer.fontFamily}
        fontSize={layer.fontSize}
        fontStyle={layer.fontStyle}
        fill={layer.fill}
        align={layer.align}
        lineHeight={layer.lineHeight}
        letterSpacing={layer.letterSpacing ?? 0}
        textDecoration={layer.textDecoration || ""}
        wrap="word"
        onDblClick={onEditText}
        onDblTap={onEditText}
      />
    );

    if (layer.textBg) {
      return (
        <Group {...common}>
          <Rect width={layer.width} height={layer.height} fill={layer.textBg} cornerRadius={4} />
          {textNode}
        </Group>
      );
    }

    return textNode;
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
      dash={layer.dash}
    />
  );
}
