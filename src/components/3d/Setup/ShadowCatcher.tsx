
export default function ShadowCatcher() {
    return (
        <>
            {/* Shadow catcher plane on XY at z=0 (Z-up). */}
            <mesh receiveShadow position={[0, 0, -0.001]} renderOrder={0}>
                <planeGeometry args={[200, 200]} />
                <shadowMaterial opacity={0.25} depthWrite={false} />
            </mesh>
        </>
    )
}
