"""Use an offline synthetic origin for embedded documents and blob URLs.

An opaque about:blank opener can make the browser reject SVG blob documents
before their scripts run. Resolve only the initial page, entirely in memory.
"""
def application_page(page):
    origin = "https://math-diagrams.test/"
    page.route(origin, lambda route: route.fulfill(
        content_type="text/html", body="<!doctype html><body></body>"), times=1)
    page.goto(origin)
    return page
