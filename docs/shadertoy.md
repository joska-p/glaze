# les uniform disponible par default

uniform vec3 iResolution; // viewport resolution (in pixels)
uniform float iTime; // shader playback time (in seconds)
uniform float iTimeDelta; // render time (in seconds)
uniform float iFrameRate; // shader frame rate (in frames per second)
uniform int iFrame; // shader playback frame
uniform float iChannelTime[4]; // channel playback time (in seconds)
uniform vec3 iChannelResolution[4]; // channel resolution (in pixels)
uniform vec4 iMouse; // mouse pixel coords. xy: current (if MLB down), zw: click
uniform samplerXX iChannel0..3; // input channel. XX = 2D/Cube
uniform vec4 iDate; // (year, month, day, time in seconds)
uniform float iSampleRate; // sound sample rate (i.e., 44100)

# le shader par defaut

void mainImage( out vec4 fragColor, in vec2 fragCoord )
{
// Normalized pixel coordinates (from 0 to 1)
vec2 uv = fragCoord/iResolution.xy;

    // Time varying pixel color
    vec3 col = 0.5 + 0.5*cos(iTime+uv.xyx+vec3(0,2,4));

    // Output to screen
    fragColor = vec4(col,1.0);

}

## doc

1. How to create shaders

This is a very brief introduction to how shaders in Shadertoy interface with the rendering platform of your choice (WebGL for the web client; OpenGL 2, OpenGL 3, or OpenGL 4 for the native app; and OpenGL ES for the iOS version). It describes the inputs and outputs the shaders need in order to produce the image, the sound, and the VR rendering.

Image shaders
Image shaders implement the mainImage() function in order to generate procedural images by computing a color for each pixel. The host application is expected to call this function once per pixel. It is the host's responsibility to provide the right inputs, read the output color, and assign that color to the screen pixel. The prototype is:

void mainImage( out vec4 fragColor, in vec2 fragCoord );

where fragCoord contains the pixel coordinates for which the shader needs to compute a color. The coordinates are in pixel units, ranging from 0.5 to resolution minus 0.5, across the rendering surface. The resolution is passed to the shader through the iResolution uniform (see below).

The resulting color is returned in fragColor as a four-component vector. The client ignores the last component. The color is returned through an "out" variable in anticipation of multiple render targets being added later.

Input Uniforms
A shader can receive several kinds of information that stay constant during a frame, through the following uniform variables:

uniform vec3 iResolution;
uniform float iTime;
uniform float iTimeDelta;
uniform float iFrameRate;
uniform int iFrame;
uniform float iChannelTime[4];
uniform vec4 iMouse;
uniform vec4 iDate;
uniform float iSampleRate;
uniform vec3 iChannelResolution[4];
uniform samplerXX iChanneli;

iFrameRate is how many frames are rendered per second. The value is averaged over about half a second, and it stays at 60 until the first sample. It is not equal to 1.0/iTimeDelta
