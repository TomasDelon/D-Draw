"""Use an offline synthetic origin for embedded documents and blob URLs.

An opaque about:blank opener can make the browser reject SVG blob documents
before their scripts run. Resolve only the initial page, entirely in memory.
"""
def application_page(page):
    origin = "https://math-diagrams.test/"
    page.route(origin, lambda route: route.fulfill(
        content_type="text/html", body="<!doctype html><body></body>"), times=1)
    # Firefox and WebKit reject the navigation before route fulfilment when
    # the context starts offline. Permit only this in-memory synthetic origin,
    # then restore offline mode before the SVG is loaded.
    page.context.set_offline(False)
    page.goto(origin)
    page.context.set_offline(True)
    return page
