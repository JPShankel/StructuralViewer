
export default function ShadowCatcher() {
    return (
        <>
            {/* Shadow catcher plane on XY at z=0 (Z-up). */}
            <mesh
                receiveShadow
                position={[0, 0, -0.001]}
                renderOrder={0}
                // Do not participate in pointer picking; clicking the "floor" should count as empty space.
                raycast={() => null}
            >
                <planeGeometry args={[200, 200]} />
                <shadowMaterial opacity={0.25} depthWrite={false} />
            </mesh>
        </>
    )
}
